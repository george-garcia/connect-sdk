/**
 * @mockbank/connect — the client SDK a partner site embeds to let users link their Mock Bank
 * account. It opens the bank's hosted consent page in a popup and, on success, hands back a
 * short-lived `public_token`. The partner's BACKEND then exchanges that token (with its secret
 * API key) for an access token. Secrets never touch the browser — exactly like Plaid Link.
 */

const DEFAULT_BANK_WEB_URL = 'http://localhost:5173';

/** Messages the hosted page posts back to the opener. Kept in sync with the bank's /connect page. */
type ConnectMessage =
  | { type: 'mockbank_connect_success'; public_token: string }
  | { type: 'mockbank_connect_exit' };

export interface ConnectConfig {
  /** Origin of the bank's hosted Connect page, e.g. "http://localhost:5173". */
  bankWebUrl?: string;
}

export interface OpenParams {
  /** The link token your backend obtained from POST /connect/link-sessions. */
  linkToken: string;
  /** Called with the public token once the user authorizes. */
  onSuccess: (publicToken: string) => void;
  /** Called if the user closes/cancels the popup without finishing. */
  onExit?: () => void;
}

export interface ConnectHandle {
  /** Launch the consent popup for a link token. */
  open(params: OpenParams): void;
}

export function createConnect(config: ConnectConfig = {}): ConnectHandle {
  const bankWebUrl = (config.bankWebUrl ?? DEFAULT_BANK_WEB_URL).replace(/\/$/, '');
  const bankOrigin = safeOrigin(bankWebUrl);

  return {
    open({ linkToken, onSuccess, onExit }: OpenParams) {
      if (typeof window === 'undefined') {
        throw new Error('@mockbank/connect can only run in a browser.');
      }
      if (!linkToken) throw new Error('A linkToken is required to open Connect.');

      const url = `${bankWebUrl}/connect?link_token=${encodeURIComponent(linkToken)}`;
      const popup = window.open(url, 'mockbank_connect', popupFeatures());

      let settled = false;
      const cleanup = () => {
        window.removeEventListener('message', onMessage);
        clearInterval(poll);
      };
      const finishExit = () => {
        if (settled) return;
        settled = true;
        cleanup();
        onExit?.();
      };

      if (!popup) {
        // Popup blocked — treat as an exit so the caller can surface guidance.
        finishExit();
        return;
      }

      const onMessage = (event: MessageEvent) => {
        // Only trust messages from the bank's hosted page.
        if (bankOrigin && event.origin !== bankOrigin) return;
        const data = event.data as ConnectMessage | undefined;
        if (!data || typeof data !== 'object') return;

        if (data.type === 'mockbank_connect_success' && typeof data.public_token === 'string') {
          settled = true;
          cleanup();
          try { popup.close(); } catch { /* ignore */ }
          onSuccess(data.public_token);
        } else if (data.type === 'mockbank_connect_exit') {
          finishExit();
        }
      };

      window.addEventListener('message', onMessage);

      // Detect the user closing the window manually.
      const poll = setInterval(() => {
        if (popup.closed) finishExit();
      }, 500);
    },
  };
}

function popupFeatures(): string {
  const w = 460;
  const h = 700;
  // Best-effort centering; guards for SSR-like envs are above.
  const dualLeft = window.screenLeft ?? window.screenX ?? 0;
  const dualTop = window.screenTop ?? window.screenY ?? 0;
  const width = window.innerWidth || document.documentElement.clientWidth || screen.width;
  const height = window.innerHeight || document.documentElement.clientHeight || screen.height;
  const left = dualLeft + (width - w) / 2;
  const top = dualTop + (height - h) / 2;
  return `scrollbars=yes,width=${w},height=${h},top=${top},left=${left}`;
}

function safeOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
