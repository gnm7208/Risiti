# Risiti

**Use it at [risiti-five.vercel.app](https://risiti-five.vercel.app).** Choose "Look around a sample business" to try it.

Finds the business payments that have no eTIMS invoice, and writes the message asking for them. "Risiti" is Swahili for
"receipt".

Since 1 January 2026, KRA [checks the costs on tax returns](https://www.kra.go.ke/news-center/public-notices/2323-validation-of-income-and-expenses-in-the-income-tax-returns)
against eTIMS, Kenya's electronic invoices. A cost without one may be refused, and the business pays tax on that money. Most
small businesses pay by M-PESA and find out which invoices are missing when the return is due.

## What it does

- **Reads your payments.** Paste M-PESA messages, or lines copied from an M-PESA statement. Cash, bank and card payments can be
  written in. The same payment is never added twice, and one that was reversed is taken out.
- **Sorts them once.** For each new name you say whether it is a business cost, a cost that needs no invoice (such as wages,
  bank fees or imports), or not business at all. The answer covers every payment to that name.
- **Shows who owes you invoices,** biggest first, and how long ago you asked.
- **Writes the message** in English or Swahili, with each payment and your KRA PIN, and opens it in WhatsApp or SMS for you to
  send.
- **Explains buyer initiated invoicing,** for suppliers too small to make invoices themselves.
- **Makes the year's list** for your accountant, as a spreadsheet.

It works without internet once opened, and nothing leaves the device. It does not connect to KRA or M-PESA.

## A second look

**Settings → Look → Carbon copy** redraws the app as a carbon receipt book. A payment’s page is pink with no invoice, yellow once you have asked and green once you have it. The classic look stays the one
you start with, and you can change back at any time. Both looks work in light and dark, and only the drawing changes.

The second look is all in `src/looks.css`, under `[data-look]` on the `<html>` element. It was designed with Google Stitch.

## Run it

```bash
npm install
npm run dev
```

`npm test`, `npm run lint` and `npm run build` are the same checks that run on GitHub.

## How it is built

React, TypeScript, Vite and Tailwind. There is no server: the records are in the browser's IndexedDB, and a service worker keeps
the app itself on the device. See [CLAUDE.md](CLAUDE.md) for the layout and rules, and [ROADMAP.md](ROADMAP.md) for what is next.

## Limits

- It knows an invoice came only when you say so. It cannot look at eTIMS or check that an invoice is real.
- The M-PESA reading is tested on made-up messages in the known formats, not yet on a real statement. A payment it cannot read is
  shown, not dropped. M-PESA messages in Swahili are not read yet.
- The list of costs that need no invoice comes from KRA's website as it was on 31 December 2026. This is not tax advice.
- The Swahili message has not been checked by a native speaker yet.
- The records are on one device. Clearing the browser's data deletes them, so save backups.

## Licence

[MIT](LICENSE)
