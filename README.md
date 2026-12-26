# Wholesaler Hub admin

React and Vite administration console for the Wholesaler Hub API.

Use Node.js 24 or later. Set the backend admin password in the backend environment. Start the backend and run:

```sh
cp .env.example .env
npm ci
npm run dev
```

Open http://localhost:5174 and sign in with the configured password. Set `VITE_API_URL` to the backend origin before `npm run build`. Serve the generated `dist/` directory with HTTPS.

Manage product photos, sizes, colours, prices, categories, branches, WhatsApp and map links, storefront content, customer balances and pending orders. Use Inventory to increase or decrease variant quantities, mark a variant out of stock and inspect its movement history. Order confirmation consumes stock once.

### Multilingual storefront
Edit any product, category, branch or storefront record; expand Gujarati & Hindi translations to enter localized text for the current English source, including custom variant fields and values. Storefront content supports sections, cards, list items, optional prices and URLs. Changing an English source requires updating its corresponding translations. Branch ratings are optional editable snapshots and the map link is the authoritative current review destination.
