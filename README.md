# Yiyo’s Loyalty Card Online

Customer-facing companion for Yiyo’s Corner. Customers receive their QR from the cashier; the same QR works as a phone screenshot without data or as a private online card link. The web card reads the synced balance from the separate loyalty database. There are no sample cards, account registration, customer write controls or POS integration.

A paid order earns at most one stamp per customer per Philippine calendar day; ten stamps earn one eligible drink. The cashier is the authority; an older online balance cannot be used to redeem. Keep card links private. No names or contact details are collected. Source uses only the public publishable key. Device secrets and backups belong only on the cashier device and private owner storage.

The separate Android cashier repository contains the shared ledger; backend schema and deployment instructions are available with the connected source package. GitHub Pages serves this folder as a static site.


## Customer experience

Open the personal QR link once, then choose **Save card on this phone** to reopen the same card from the website in that browser. **Save QR image** keeps a scannable image for no-data visits. The customer may also add the website to their home screen using their browser. The public app shell is cached for offline opening after a successful online visit; the balance is fetched online only, and no fake balance is shown. The saved private link can be forgotten at any time. No staff credentials or customer balances are cached by the service worker.

Run `node --test card.test.cjs` for customer saved-card, invalid-link, server balance and offline public-shell checks.
