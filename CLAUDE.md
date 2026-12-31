# Risiti

Offline app that finds business payments with no eTIMS invoice and writes the message asking for one. React, TypeScript, Vite,
Tailwind 4. No backend.

## Commands

`npm run dev`, `npm test`, `npm run lint`, `npm run build`

## Layout

- `src/lib/book.ts`: the saved data (suppliers and payments), its cleaning, and every change to it. `EXEMPT` is KRA's list
- `src/lib/ledger.ts`: what each payment still needs (`stateOf`) and the sums, always worked out and never stored
- `src/lib/mpesa.ts`: reads pasted messages and statement lines
- `src/lib/messages.ts`: the message to a supplier
- `src/lib/db.ts`: the only code that touches IndexedDB
- `src/hooks/useBook.ts`: the records in memory. `changeBook` is the one way pages save. It also keeps open tabs in step
- `src/pages/`, `src/components/`: screens. `Receipt` is the torn-off strip used for every list
- `src/sw.template.js`: turned into `dist/sw.js` by the plugin in `vite.config.ts`

## Rules

- Money is whole cents. Days are `2026-03-24`, in local time.
- A supplier's rule covers all its payments. `payment.rule` is set only on one that differs.
- `invoice: ''` means the invoice came and its number is unknown. No `invoice` means it has not come.
- An M-PESA code can be in the records only once. A payment that cannot be read must be shown, not dropped.
- Pink is missing, yellow is asked for, green is covered, always with a word beside the colour.
- Change `EXEMPT` only from KRA's own page, and note the day it was read.
- Never say a cost will be accepted or refused. KRA decides.
- Saved data is read through `cleanBook` and `cleanSettings`. Extend them with any new field and keep old backups readable.
- The colours are chosen twice, in `index.html` before the first paint and in `src/lib/theme.ts`. Keep them the same.
- Nothing is sent for the owner. Links open WhatsApp or SMS with the text ready.
