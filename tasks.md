# tasks.md: small steps in order

One task at a time. Stop after each task so I can check it.
Order matters: rules first (so the tests go green), then the page.
Never touch test-tool.js, tests.html or T1 to T8.

---

## Task 1 (R3c, R3d, R3b, R6a) — files: content.js, index.html, ui.js (text only) — DONE
Create content.js and the index.html shell. Tailwind CDN link, script tags in order content.js, logic.js, ui.js.

content.js must already hold: page title, heading for each of the three forms (add customer, add udhaar, take payment), input labels (name, phone, limit, amount, date), button text, list column titles (name, phone, limit, balance), empty states ("No customers yet.", "No entries yet."), and one success message per form.

index.html: three form blocks, each with its own message slot (an empty `<p>` with an id) directly under that form, one list container, one history panel container, and `<title>` set from content.js.

ui.js in this task only paints text from content.js (`data-text` and `data-placeholder`). No form logic, no rendering, no storage. Tasks 6 to 8 add those.

Check: page opens with no console errors and looks styled. The browser tab title comes from content.js. Three message slots exist in the DOM, each inside its own form block. No visible text is typed directly in index.html.

## Task 2 (R1, R1a, R1b, R2b) — file: logic.js — DONE
Write the helpers `normalizePhone` and `toWholeRupees`, then `createKhata` (empty start for now) and `addCustomer`. Name needs a letter and no digits. Phone needs 5 or more digits (R1c). Limit goes through `toWholeRupees`, so the string "5000" from a form works. Duplicate check uses `normalizePhone`.

Check: tests.html shows T3 passing. In the console: "0300 1" is refused as a duplicate of "0300-1"; `limit: "5000"` is accepted; `"5000.5"`, `0` and `-1` are refused; name `"123"` is refused; phone `"030"` is refused.

## Task 3 (R2a, R3a, R3e, R4, R4a, R4b, R6) — file: logic.js — DONE
Add `isRealDate`, `addUdhaar` and `getBalance`. Amount goes through `toWholeRupees`. Lookup uses `normalizePhone`. Refuse a bad date, an unknown phone, and anything that pushes the balance past the limit.

Check: T1, T4, T5 and T6 pass. In the console: `addUdhaar("0300 1", ...)` finds the customer saved as "0300-1"; `"1,500"` is accepted as 1500; `date: "2026-02-30"` is refused; `getBalance("0000-0")` returns 0; after every refusal the balance is unchanged (R6).

## Task 4 (R5, R3a, R6) — file: logic.js — DONE
Add `addPayment` with the same amount, date and lookup checks, plus refuse a payment larger than the balance.

Check: T2, T7 and T8 pass, so tests.html shows **8 of 8**. In the console, a payment of 1001 against a balance of 1000 is refused and the balance stays 1000.

## Task 5 (R7a, R7b) — file: logic.js — DONE
Add `getData`, and make `createKhata(savedData)` accept only valid saved data: `version === 1`, customers array, each customer with a non-empty name, a phone, an integer limit of 1 or more, and an entries array of known types with integer amounts and real dates. Deep copy in and out.

Check: add a customer and an udhaar in the console, then `createKhata(k.getData()).getBalance(phone)` returns the same balance. `null`, `"oops"`, `{ version: 2 }` and a customer with `entries: "no"` all start empty without throwing. Mutating the object returned by `getData()` does not change the balance.

## Task 6 (R1a, R1c, R6a, R7) — files: ui.js, content.js — DONE
Wire the customer form. On startup, `load()` the saved data and hand it to `createKhata`. Typing and pasting ignore letters and symbols. On submit, a digit count other than 11 is refused with a message in that form's own slot. Success clears the form, shows the success text, and saves.

Check: add a customer, then look in devtools → Application → Local Storage: the key `mini-khata-v1` holds that customer (the visible list arrives in Task 7). Typing `0300123456` is refused with the message under the customer form and the values stay. A duplicate is refused and lands in the same slot, not the other two. Re-open tests.html: still 8 of 8.

## Task 7 (R3, R3c, R3d, R6a, R7) — file: ui.js — DONE
Draw the list with name, phone, limit and balance, sorted A to Z, money as "Rs 1,500", and "No customers yet." when empty. Wire the udhaar and payment forms, with the date input defaulting to today.

Check: refresh shows the customer added in Task 6. Udhaar 1500 then payment 500 shows balance Rs 1,000. An over-limit udhaar is refused and the balance is unchanged. A payment bigger than the balance is refused. Each refusal lands in the slot of the form used, not the other two. Re-open tests.html: still 8 of 8.

## Task 8 (R3b, R6a) — file: ui.js — DONE
Add the history panel. Clicking a customer opens their entries, newest date first, same-date entries in the order they were added, each with date, type and amount. "No entries yet." when empty. Keep the panel open on that customer after an accepted udhaar or payment.

Check: two entries on different dates show newest first; two on the same date keep insertion order. A customer with no entries shows "No entries yet.". Adding an udhaar for the open customer keeps the panel open and the new entry appears. Refresh closes the panel and the rest of the page is still correct. Re-open tests.html: 8 of 8.

---

## Task 9 (R8, R4a) — files: logic.js, tests.js — DONE
Add `removeCustomer(phone)` to logic.js: find by `normalizePhone`, refuse an unknown phone, refuse a balance that is not 0, otherwise remove the customer and every entry they have.

Then add T9 and T10 at the bottom of tests.js. Do not touch T1 to T8.
- T9 (R8): a customer with balance 0 can be deleted.
- T10 (R8): a customer with a balance is refused, and the balance stays the same.

Check: tests.html shows **10 of 10**. In the console, `removeCustomer("0000-0")` is refused with "No customer with this phone number.", and deleting the same settled customer twice refuses the second time.

## Task 10 (R6a, R8) — files: index.html, content.js, ui.js — DONE
- index.html: a fourth message slot, `<p id="list-message">`, under the list heading.
- content.js: the Delete button text and a success message for a delete.
- ui.js: add the list slot to `MESSAGE_SLOTS`, draw a Delete button on every row, make a click on it delete the row instead of opening the history, and clear `selectedPhone` plus the history panel when the open customer is deleted. Save and re-render after a delete.

Check: delete a settled customer: the row goes, a confirmation appears under the list, and a refresh keeps it gone. Delete a customer with a balance: refused under the list, the row stays, the balance is unchanged. Deleting the open customer closes the history panel. tests.html is still 10 of 10. (Task 11 hides the button on rows with a balance; the refusal in the code stays as a safety net.)

## Task 11 (R8, R8a, R6a) — files: index.html, content.js, ui.js — DONE
- index.html: a delete confirmation dialog, hidden until it is used: heading, one line for the customer, a Cancel button and a Delete button. `role="dialog"` and `aria-modal="true"`.
- content.js: the dialog strings only (heading, warning, Cancel, Delete).
- ui.js: draw the Delete button only when the balance is 0, with an empty action cell on every other row. A Delete click opens the dialog and remembers the phone; Cancel or Escape closes it and changes nothing; Delete calls `deleteCustomer`, which saves, closes the dialog and redraws. Keep the refusal branch in `deleteCustomer` as a safety net, because T10 calls logic.js directly.

Check: a settled row shows Delete, a row with a balance does not. Delete asks first. Cancel leaves the row, shows no message, and the same for Escape. Confirming removes the row, shows "Customer deleted." under the list, and a refresh keeps it gone. Pay a balance down to 0 and the button appears on that row. Deleting the open customer closes the history panel. tests.html is still 10 of 10.

---


## Rule coverage

| Rule | Task |
|---|---|
| R1, R1b, R2b | 2 |
| R1a | 2, 6 |
| R1c | 6 |
| R2, R2a, R3e, R4, R4a, R4b | 3 |
| R3, R3c, R3d | 7 (R3b and R6a also in Task 1) |
| R3a | 3, 4 |
| R3b | 1, 8 |
| R5 | 4 |
| R6 | 3, 4, 7 |
| R6a | 1, 6, 7, 10, 11 |
| R7 | 6, 7 |
| R7a, R7b | 5 |
| R8 | 9, 10, 11 |
| R8a | 11 |
