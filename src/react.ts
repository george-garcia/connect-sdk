import { useCallback, useMemo } from 'react';
import { createConnect } from './index';

export interface UseMockBankConnectParams {
  /** Origin of the bank's hosted Connect page (defaults to http://localhost:5173). */
  bankWebUrl?: string;
  /** The link token from your backend. `open` is a no-op until this is set. */
  linkToken?: string | null;
  /** Called with the public token once the user authorizes. */
  onSuccess: (publicToken: string) => void;
  /** Called if the user cancels/closes the popup. */
  onExit?: () => void;
}

export interface UseMockBankConnect {
  /** Launch the hosted consent popup. */
  open: () => void;
  /** True once a link token is available. */
  ready: boolean;
}

/**
 * React binding for @mockbank/connect. Pass a `linkToken` obtained from your backend; call
 * `open()` (e.g. from a button) to launch the bank's hosted consent flow.
 */
export function useMockBankConnect(params: UseMockBankConnectParams): UseMockBankConnect {
  const { bankWebUrl, linkToken, onSuccess, onExit } = params;
  const connect = useMemo(() => createConnect({ bankWebUrl }), [bankWebUrl]);

  const open = useCallback(() => {
    if (!linkToken) return;
    connect.open({ linkToken, onSuccess, onExit });
  }, [connect, linkToken, onSuccess, onExit]);

  return { open, ready: Boolean(linkToken) };
}
