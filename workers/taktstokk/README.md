# Taktstokk AI-modus worker

Optional Cloudflare Worker for Taktstokk. It is not deployed, and this folder contains no API key.

The page at `/taktstokk/` runs a local rule engine. AI mode is off. To connect it later, deploy this worker yourself and edit `taktstokk/js/config.js`:

```js
export const AI_CONFIG = {
  enabled: true,
  endpoint: "https://<your-worker>/interview"
};
```

The browser posts `{ locale, transcript }` and expects `{ utterance, done }`. The model key stays in a Worker secret.

## Configure

```bash
cd workers/taktstokk
npx wrangler secret put AI_API_KEY
```

Set `ALLOWED_ORIGIN` to the site origin, for example `https://abstinensa.no`, under `[vars]` in `wrangler.toml` or as its own secret. `POST /interview` is refused until that origin is set, and it is refused when the request `Origin` is missing or different. The API key is sent only to an https host listed in `AI_ALLOWED_HOSTS` (default `api.openai.com`).

`AI_BASE_URL` defaults to `https://api.openai.com/v1`. `AI_MODEL` defaults to `gpt-4.1-mini`. Another OpenAI-compatible host has to be added to `AI_ALLOWED_HOSTS` before `AI_BASE_URL` may point at it.

Do not commit `.dev.vars`, `wrangler.toml` secrets, or a key inside the static site.

## Local check

```bash
npx wrangler dev
```

`GET /health` reports whether a key and an allowed origin are present. It does not print the key.

## What it does not do

The worker does not replace the local estimates. If the call fails, the page keeps the rule-based question. Deploy and DNS are left to whoever turns the mode on.
