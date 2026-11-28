# BRODIX Crypto Intelligence

A read-only educational crypto market dashboard using CoinGecko Demo API data.

## Included
- CoinGecko market list and global market overview
- Local-only manual portfolio tracker (no wallet connection)
- Local-only watchlist
- Rule-based market-data explainer (not a generative AI model)
- Cloudflare Worker API proxy so the CoinGecko key is not exposed in browser code
- GitHub Actions workflow for GitHub Pages

## Architecture
- `index.html`, `styles.css`, `app.js`, `config.js`: static website
- `worker/`: Cloudflare Worker that securely adds your CoinGecko Demo API key
- `.github/workflows/deploy.yml`: publishes the static site from `main`

## 1. Create your CoinGecko Demo API key
Create a free Demo API account and generate an API key in the CoinGecko Developer Dashboard:
https://www.coingecko.com/en/api/pricing

CoinGecko Demo API base URL: `https://api.coingecko.com/api/v3`
The Worker sends the key in the `x-cg-demo-api-key` header.

## 2. Deploy the API proxy to Cloudflare Workers
You need Node.js/npm and a Cloudflare account.

From the repository root:
```bash
cd worker
npx wrangler login
npx wrangler secret put COINGECKO_API_KEY
```
Paste the CoinGecko Demo API key when prompted. Do not put it in source code, GitHub commits, screenshots, or chat messages.

For initial testing, `ALLOWED_ORIGIN = "*"` is set in `worker/wrangler.toml`. After the GitHub Pages site is live, change it to your exact site origin, for example:
`https://YOUR-USERNAME.github.io`
Then deploy again:
```bash
npx wrangler deploy
```
Copy the Worker URL printed by Wrangler.

Optional health check:
`https://YOUR-WORKER-URL/api/health`

## 3. Connect the website to the Worker
Open `config.js` in the repository root and replace the placeholder with your Worker URL:
```js
window.BRODIX_CONFIG = {
  API_BASE: "https://YOUR-WORKER-URL"
};
```
Do not add a trailing slash. Save and commit.

## 4. Publish the website with GitHub Pages
1. Create a GitHub repository named `brodix-crypto-intelligence`.
2. Upload all files and folders from this project ZIP to the repository root. Keep `.github/workflows/deploy.yml` in its exact folder.
3. Commit the files to the `main` branch.
4. In GitHub, open **Settings → Pages**.
5. Under **Build and deployment → Source**, choose **GitHub Actions**.
6. Open the **Actions** tab and wait for the Pages workflow to finish.
7. Your site will be published at `https://YOUR-USERNAME.github.io/brodix-crypto-intelligence/`.

If your Pages site uses a project URL, the allowed origin is still the origin only:
`https://YOUR-USERNAME.github.io`
(no repository path and no trailing slash).

## 5. Local testing
You can preview the static files with any local static web server, but the Worker must be deployed and `config.js` must contain its URL. For example:
```bash
python -m http.server 8000
```
Open `http://localhost:8000`. If you restrict `ALLOWED_ORIGIN`, temporarily set it to `*` for local testing, then restore the exact production origin before public launch.

## Important limitations
- This project does not connect to Binance or any exchange, place orders, or move funds.
- Portfolio entries and watchlist are stored in this browser's local storage. They are not account-backed or synced.
- The “Market data explainer” is a small rule-based assistant using the current page snapshot; it is not an external AI model.
- CoinGecko data availability, update frequency, request limits, and terms depend on your API plan. Avoid very frequent refreshes.
- This is an educational information tool, not financial advice or a recommendation to buy or sell assets.
- The API proxy has a fixed asset allowlist and simple caching headers. For a public production service, add abuse protection/rate limiting and monitor API usage.
