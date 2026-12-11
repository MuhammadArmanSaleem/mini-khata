# spec.md: WHAT we are building

## Goal
A shopkeeper in Karachi writes udhaar in a paper khata and makes mistakes. This page keeps every customer's udhaar and payments in one place and shows who owes how much, so no balance is ever added up by hand.

## Features
- Add a customer (name, phone, udhaar limit)
- Add udhaar
- Receive a payment
- Show every customer with their balance
- Open one customer and see their entries (each udhaar and payment with its date and amount)
- Delete a customer whose balance is 0, after asking first

## Rules
- R1: A customer needs a name, a phone number and an udhaar limit (whole rupees, above 0). Two customers cannot have the same phone number.
- R1a: The phone is the customer's ID. The page accepts only digits, spaces and dashes, and the phone must be exactly 11 digits, like 03001234567. A leading + is refused, because a +92 number would be 12 digits. Compare digits only, so "0300-1", "0300 1" and "03001" are the same customer. That applies to the duplicate check and to every lookup (udhaar, payment, balance), so a saved customer is found however the phone is typed. Save the phone as typed, trimmed.
- R1b: The name is trimmed and needs at least 1 letter. Digits and symbols are refused.
- R1c: The 11-digit rule is enforced by the page (ui.js). While typing, the page ignores letters and symbols. On submit, any digit count other than 11 is refused with a message under the customer form. logic.js only demands 5 digits or more, because the given tests use short phones like "0300-1" and tests.js may not be changed. This is the one place where logic.js is looser than the page, and it is on purpose so T1 to T8 keep passing.
- R2: Udhaar and payment amounts are whole rupees, more than 0.
- R2a: Amounts are typed as text. Spaces and commas are removed first, so "1,500" means 1500. Anything that is not a whole number after that is refused with a clear message. Decimals are refused, never rounded.
- R2b: The limit is cleaned the same way as an amount (R2a) and must be a whole number, 1 or more. There is no upper limit.
- R3: Balance = all udhaar minus all payments. Each customer has a separate balance.
- R3a: Every udhaar and every payment is saved as its own entry: type, amount, date. The balance is always calculated from the entries, never saved as a number.
- R3b: Opening a customer shows their entries, newest date first, each with date (2026-12-09 style), type and amount. Entries on the same date stay in the order they were added. If there are no entries, show "No entries yet." The panel stays open on that customer after an accepted udhaar or payment, and closes after a refresh.
- R3c: The customer list shows name, phone, limit and balance, sorted by name A to Z. Money is shown as "Rs 1,500": thousands with a comma, no paisa.
- R3d: When there are no customers, show "No customers yet."
- R3e: The date must be a real date in 2026-12-09 form. Anything else is refused.
- R4: New udhaar cannot take the balance above the limit. Exactly at the limit is allowed.
- R4a: Udhaar or payment for a phone that is not saved is refused with "No customer with this phone number."
- R4b: getBalance for an unknown phone returns 0.
- R5: A payment cannot be more than the balance.
- R6: If something is refused, nothing changes and the page shows a clear message.
- R6a: Each of the three forms and the customer list has its own message slot. The refusal message appears in the slot of the form (or list) that was used and stays until the next action. A successful action shows a short confirmation in the same slot. On refusal the typed values stay in the form. On success the form is cleared.
- R7: The data is still there after refreshing the page.
- R7a: All data is saved under one localStorage key, "mini-khata-v1", shaped like this:
  `{ version: 1, customers: [ { name, phone, limit, entries: [ { type: "udhaar" | "payment", amount, date } ] } ] }`
- R7b: On the first open nothing is saved yet, so the list is empty. On every normal open the saved customers and entries are loaded and shown (that is R7). Only if the saved data is damaged or from another version is it thrown away and the app starts empty, so it never crashes and never shows a technical error to the shopkeeper.
- R8: A customer can be deleted only when their balance is 0. A customer with a balance above 0 cannot be deleted. Deleting removes the customer and every entry they have, for good.
- R8a: The Delete button appears only on a row whose balance is 0. Clicking it opens a confirmation dialog that names the customer and says the deletion cannot be undone. The dialog has a Cancel button and a Delete button. Nothing is removed until Delete is confirmed. Cancel, or the Escape key, closes the dialog, removes nothing and shows no message. After a confirmed delete the dialog closes, the list and the history redraw, and the list message slot shows the confirmation. The refusal inside logic.js (R8) stays, because tests.js calls it directly (T10).

## Edge cases
(What can go wrong? What should the app do then?)
- Phone has letters or symbols, is shorter than 11 digits in the page, or shorter than 5 digits in logic.js: refused, message under the customer form.
- Name is empty, only spaces, or contains digits: refused.
- Limit is empty, 0, negative, decimal or text: refused.
- Amount is empty, 0, negative, decimal or text: refused, balance stays the same.
- Date is empty or not a real date: refused (R3e).
- Payment is bigger than the balance: refused (R5).
- Udhaar would push the balance above the limit: refused (R4).
- Phone is not a saved customer: refused (R4a).
- The same phone typed in another way is still a duplicate (R1a).
- Two entries on the same date: both kept, in the order they were added.
- Saved data is damaged or from another version: start empty (R7b).
- A customer with a balance above 0 has no Delete button at all. If logic.js is asked directly it still refuses, and nothing is removed (R8, T10).
- Delete a customer whose balance is 0: the dialog asks first, then the customer and all their entries go.
- Cancel or Escape in the delete dialog: nothing is removed, no message appears, the list is unchanged.
- A payment brings the balance to 0: that row shows the Delete button as soon as the list redraws.
- The customer whose history is open gets deleted: the history panel closes and the list updates.
- Refresh while typing: typed values are lost, saved data is not.

## Not included
(What are we NOT building?)
- Login, accounts, online payment, SMS or WhatsApp reminders.
- Editing a customer, a limit, or an entry. Deleting a settled customer is allowed (R8).
- Undo after deleting a customer.
- Reports, a total for all customers, or export.
- More than one shop or more than one user.

## Change log
- Version 1: first version (R1 to R7).
- Version 1.1 (2026-12-09): filled the open gaps with R1a, R1b, R2a, R2b, R3a to R3e, R4a, R4b, R6a, R7a, R7b, and added the customer history screen that the date in addUdhaar/addPayment was already asking for. R8 is still free for the client change.
- Version 1.2 (2026-12-09): phone is now exactly 11 digits in the page (R1a), and R1c records why logic.js stays looser so T1 to T8 keep passing. AGENTS.md rules tidied so they no longer contradict each other.
- Version 1.3 (2026-12-09): plan review fixes. R1a now says every lookup compares digits only. R1c says the page filters typing and refuses a wrong digit count on submit. R2b cleans the limit like an amount. R3b sets the history panel behaviour and the same-date order. R6a gives each form its own message slot.
- Version 1.4 (2026-12-09): removed the leading + from the phone (R1a). +92 numbers are 12 digits, so allowing + but demanding exactly 11 digits could never be submitted.
- Version 2 (2026-12-10): client change. R8 added: a customer with balance 0 can be deleted, a customer with a balance cannot. New tests T9 and T10. The customer list gets its own message slot (R6a).
- Version 2.1 (2026-12-10): client follow-up. R8a added: the Delete button shows only on settled rows, and a confirmation dialog comes before the delete. The docs now talk about the app only, with no grading wording.
