# plan.md: HOW we will build it

## Files
(What does each file do?)

| File | Job |
|---|---|
| index.html | The page. Tailwind CDN link, then three script tags in order: content.js, logic.js, ui.js. Holds three forms (customer, udhaar, payment), **three form message slots plus one under the customer list**, the customer list, one history panel, and one delete confirmation dialog that stays hidden until it is used. No text written by hand, only keys into content.js. The `<title>` is set from content.js too. |
| content.js | One object with the static text: headings, labels, buttons (including Delete), column titles, placeholders, success messages, the delete dialog's heading, warning, Cancel and Delete, "No customers yet.", "No entries yet.". It does **not** hold error text: errors are printed exactly as logic.js returns them (AGENTS.md line 28). |
| logic.js | The rules only. No page, no localStorage, no content.js. Returns `{ ok: true }` or `{ ok: false, error: "plain English" }`. Holds the phone, money and date checks so they can be tested. |
| ui.js | Reads the forms, calls logic.js, draws the list and the history, writes messages into the right slot, and saves/loads localStorage under the key `mini-khata-v1`. Enforces the 11-digit phone (R1c) and fills today's date. |
| test-tool.js, tests.html, tests.js | Given files. Not touched. T1 to T8 stay green; T9 and T10 are added at the bottom after the client change. |

Why logic.js never reads content.js: `tests.html` loads only test-tool.js, logic.js and tests.js. If logic.js needed content.js, every test would crash.

## Data
(What do we save, and what does it look like?)

One localStorage key, `mini-khata-v1` (R7a). Nothing else is stored:

    {
      version: 1,
      customers: [
        {
          name: "Ahmed",
          phone: "0300-1",
          limit: 5000,
          entries: [
            { type: "udhaar", amount: 1500, date: "2026-12-01" },
            { type: "payment", amount: 500, date: "2026-12-02" }
          ]
        }
      ]
    }

- The balance is never saved. It is calculated from the entries every time (R3, R3a).
- `phone` is saved as typed, trimmed, but every comparison uses its digits only (R1a).
- `limit` and `amount` are saved as numbers, never strings (R2a, R2b).
- On load: `JSON.parse` inside try/catch. Missing, broken, or `version !== 1` means start empty (R7b). No alert, no crash.
- On every accepted action: `save()` writes `getData()` back to the key.
- Deleting a customer (R8) removes that customer object and every entry inside it; nothing else in the store changes.
- The pending delete is memory only (`pendingDeletePhone`): the dialog knows which phone it is asking about, and nothing is removed or saved until Delete is confirmed (R8a).
- The open customer for the history panel is kept in memory only (`selectedPhone`), so a refresh closes the panel (decision: stay open after an add, reset on refresh).

## Functions
(Which function follows which rule?)

| Function | Rules | What it does |
|---|---|---|
| `normalizePhone(value)` | R1a | Digits only: removes spaces and dashes. Used by the duplicate check **and** by every lookup, so the shopkeeper can type a saved phone any way. |
| `toWholeRupees(value)` | R2a, R2b | Trims, removes spaces and commas, and returns a number only when the result is a whole number above 0. Otherwise returns `null`. Used by limit, udhaar and payment, so text from the form never reaches arithmetic as a string. |
| `isRealDate(text)` | R3e | Matches `2026-12-09` and then round-trips the date: parse it and check the year, month and day come back unchanged, so `2026-02-30` is refused. |
| `createKhata(savedData)` | R7b | Returns the object of functions. Accepts `savedData` only when `version === 1`, `customers` is an array, and every customer has a non-empty string `name`, a string `phone`, an integer `limit` of 1 or more, and an `entries` array whose items are `{ type: "udhaar" | "payment", amount: integer > 0, date: real date }`. Otherwise starts empty. Always deep-copies, so the caller's object is never touched. |
| `addCustomer({ name, phone, limit })` | R1, R1a, R1b, R2b | Trims name and phone. Name needs 1 or more letters and no digits. Phone needs 5 or more digits (R1c). `toWholeRupees(limit)` must not be null. Refuses a duplicate by `normalizePhone`. Pushes `{ name, phone, limit, entries: [] }`. |
| `addUdhaar(phone, amount, date)` | R1a, R2a, R3a, R3e, R4, R4a | Finds the customer by `normalizePhone`. `toWholeRupees(amount)` must not be null. `isRealDate(date)` must pass. Refuses when `getBalance(phone) + amount > limit`, then pushes `{ type: "udhaar", amount, date }`. |
| `addPayment(phone, amount, date)` | R2a, R3a, R3e, R4a, R5 | Same three checks, then refuses `amount > getBalance(phone)`, otherwise pushes `{ type: "payment", amount, date }`. |
| `getBalance(phone)` | R3, R4b | Adds udhaar, subtracts payments, returns a number. Unknown phone returns 0. |
| `removeCustomer(phone)` | R8, R4a | Finds by `normalizePhone`. Refuses an unknown phone. Refuses when the balance is not 0. Otherwise removes the customer and all their entries, for good. |
| `getData()` | R7a | Returns a deep copy of `{ version: 1, customers: [...] }`, ready for `JSON.stringify`, so nothing outside can mutate the internals. |
| `formatMoney(n)` (ui.js) | R3c | `0` becomes `"Rs 0"`, `1500` becomes `"Rs 1,500"`. The `Rs` prefix comes from content.js. |
| `render()` (ui.js) | R3b, R3c, R3d, R8a | Rebuilds the list (name, phone, limit, balance, and a Delete button only when the balance is 0) sorted by name with `localeCompare`, then by phone when names match. Uses `textContent`, never `innerHTML`, for saved values. Draws the history of `selectedPhone` with entries sorted by date newest first and, on the same date, in the order they were added. Shows "No customers yet." / "No entries yet.". |
| `buildActionCell(customer)` (ui.js) | R8a | A Delete button when `getBalance(customer.phone) === 0`; otherwise an empty cell, so the columns stay aligned. |
| `openDeleteDialog(phone)` / `closeDeleteDialog()` (ui.js) | R8a | Fills the dialog with `name - phone` from `getData()`, remembers the phone in `pendingDeletePhone`, shows the dialog, and focuses Cancel. Closing hides the dialog and clears `pendingDeletePhone`. |
| `deleteCustomer(phone)` (ui.js) | R8, R8a, R6a | Runs only after confirmation. Refuses with the logic.js error if the balance is no longer 0, otherwise saves, clears `selectedPhone` when the open customer goes, redraws list and history, closes the dialog and shows the confirmation in the list slot. |
| `showMessage(formId, text, isError)` (ui.js) | R6a | Clears all four slots (three forms and the list), then writes into the slot belonging to the form that was used. Errors come from `result.error` exactly as returned. Success text comes from content.js and the form is cleared. |
| `save()` / `load()` (ui.js) | R7a, R7b | `save()` writes `getData()`; `load()` parses with try/catch and hands the result to `createKhata`. |
| `selectedPhone` (ui.js) | R3b | The open customer. Kept after an accepted add, cleared on refresh, set by clicking a customer. |

Every rule from R1 to R8a appears in this table at least once.

## How we will test
- Open `tests.html` in the browser. It must show **10 of 10 tests passed**: the given T1 to T8 plus T9 and T10. No build, no server, no install.
- After the UI is wired, re-open `tests.html` after every task, so a UI change can never break logic.
- Manual checks are listed task by task in tasks.md, with the rule number and what to look at.
- Refresh the page after each manual step to prove R7 (data survives).
- Final check: open index.html, use the three forms, open a history, cancel one delete, confirm another, then refresh and confirm the list and balances are still right.
