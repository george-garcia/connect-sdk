# @mockbank/connect

The Mock Bank **Connect** SDK. Let your users securely link their Mock Bank account to your app,
then pull or push funds with their consent — a small, framework-agnostic, Plaid-Link-style flow.

> The SDK runs entirely in the browser and only ever handles **public** tokens. Your secret
> partner API key and the resulting access token live on **your backend**.

## Install

```bash
npm install @mockbank/connect
```

## How the flow works

```
your backend ──(secret API key)──▶  POST /connect/link-sessions   ──▶  link_token
your frontend ─(@mockbank/connect)▶  hosted consent popup          ──▶  public_token
your backend ──(secret API key)──▶  POST /connect/token            ──▶  access_token
your backend ──(access_token)────▶  POST /connect/transfers        ──▶  money moves
```

## React

```tsx
import { useMockBankConnect } from '@mockbank/connect/react';

function LinkBankButton({ linkToken }: { linkToken: string }) {
  const { open, ready } = useMockBankConnect({
    linkToken,                       // fetched from YOUR backend
    bankWebUrl: 'http://localhost:5173',
    onSuccess: async (publicToken) => {
      // hand the public token to YOUR backend to exchange for an access token
      await fetch('/api/connect/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ public_token: publicToken }),
      });
    },
    onExit: () => console.log('user cancelled'),
  });

  return <button disabled={!ready} onClick={open}>Connect your bank</button>;
}
```

## Vanilla JS

```ts
import { createConnect } from '@mockbank/connect';

const connect = createConnect({ bankWebUrl: 'http://localhost:5173' });
connect.open({
  linkToken,
  onSuccess: (publicToken) => { /* send to your backend */ },
  onExit: () => {},
});
```

## API

- `createConnect({ bankWebUrl? })` → `{ open({ linkToken, onSuccess, onExit }) }`
- `useMockBankConnect({ linkToken, bankWebUrl?, onSuccess, onExit? })` → `{ open, ready }`

The popup posts a message back to the opener on completion; the SDK verifies the message origin
against `bankWebUrl` before resolving.

## Publishing to npm

The package is publish-ready (builds on `prepare`, ships `dist/` only, `publicConfig.access = public`).
The scoped name `@mockbank/connect` requires an npm org named `mockbank` (free for public packages) —
create it at npmjs.com, or rename to an unscoped name like `mockbank-connect`.

```bash
npm login
npm publish        # builds via prepare, then publishes (access: public)
```

Consumers then depend on the published version:

```jsonc
// package.json
"dependencies": { "@mockbank/connect": "^0.1.0" }
```

Until it's published, a consumer can depend on it straight from GitHub (npm builds it via `prepare`):

```jsonc
"dependencies": { "@mockbank/connect": "github:george-garcia/connect-sdk" }
```
