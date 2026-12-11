// ui.js: the page.
// All eleven tasks are complete: load/save, customer list, udhaar, payment, history, delete with confirmation.

const STORAGE_KEY = "mini-khata-v1";

const MESSAGE_SLOTS = {
  customer: "customer-message",
  udhaar: "udhaar-message",
  payment: "payment-message",
  list: "list-message",
};

const MESSAGE_BASE_CLASS = "min-h-[1.25rem] text-sm";
const CELL_CLASS = "border-b border-slate-100 py-2 pr-3";
const NUMBER_CELL_CLASS = "border-b border-slate-100 py-2 text-right";

let khata = createKhata();
let selectedPhone = null;
let pendingDeletePhone = null;

function textAt(key) {
  return key.split(".").reduce(function (node, part) {
    return node == null ? undefined : node[part];
  }, CONTENT);
}

function paintStaticText() {
  document.title = CONTENT.title;

  document.querySelectorAll("[data-text]").forEach(function (el) {
    const value = textAt(el.dataset.text);
    if (typeof value === "string") el.textContent = value;
  });

  document.querySelectorAll("[data-placeholder]").forEach(function (el) {
    const value = textAt(el.dataset.placeholder);
    if (typeof value === "string") el.placeholder = value;
  });
}

// R7b: broken or missing saved data starts empty, without a technical error.
function load() {
  let saved = null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (error) {
    saved = null;
  }

  khata = createKhata(saved);
}

// R7a: the whole object is written back after every accepted action.
function save() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(khata.getData()));
    return true;
  } catch (error) {
    return false;
  }
}

// R6a: one slot per form, and the other two are cleared on every action.
function clearMessages() {
  Object.keys(MESSAGE_SLOTS).forEach(function (formName) {
    const slot = document.getElementById(MESSAGE_SLOTS[formName]);
    if (!slot) return;
    slot.textContent = "";
    slot.className = MESSAGE_BASE_CLASS;
  });
}

function showMessage(formName, text, isError) {
  clearMessages();

  const slot = document.getElementById(MESSAGE_SLOTS[formName]);
  if (!slot) return;

  slot.textContent = text;
  slot.className = MESSAGE_BASE_CLASS + " " + (isError ? "text-red-600" : "text-emerald-600");
}

// R1a: letters and symbols never reach the field, by typing or by paste.
function filterPhoneInput(input) {
  input.addEventListener("input", function () {
    const next = input.value.replace(/[^0-9\s-]/g, "");
    if (next !== input.value) input.value = next;
  });
}

// R1c: the page counts digits and refuses anything but 11.
function phoneDigitCount(text) {
  return text.replace(/\D/g, "").length;
}

// R3c: whole rupees with thousands separators.
function formatMoney(amount) {
  const text = String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return CONTENT.money.prefix + " " + text;
}

// R3e: today as 2026-12-09, in the shopkeeper's own time zone.
function todayText() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

function clearNode(node) {
  node.textContent = "";
}

function appendCell(row, text, className) {
  const cell = document.createElement("td");
  cell.className = className;
  cell.textContent = text;
  row.appendChild(cell);
}

// R8a: only a settled row gets a Delete button; every other row keeps the cell empty.
function buildActionCell(customer) {
  const cell = document.createElement("td");
  cell.className = "border-b border-slate-100 py-2 text-right";

  if (khata.getBalance(customer.phone) !== 0) return cell;

  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = "delete";
  button.dataset.phone = customer.phone;
  button.className = "rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50";
  button.textContent = CONTENT.list.delete;

  cell.appendChild(button);
  return cell;
}

// R3c, R3d: name, phone, limit, balance, sorted A to Z.
function renderCustomers() {
  const rows = document.getElementById("customer-rows");
  const empty = document.getElementById("list-empty");
  if (!rows) return;

  const customers = khata.getData().customers.slice().sort(function (a, b) {
    const byName = a.name.localeCompare(b.name);
    return byName !== 0 ? byName : a.phone.localeCompare(b.phone);
  });

  clearNode(rows);

  customers.forEach(function (customer) {
    const row = document.createElement("tr");
    row.dataset.phone = customer.phone;
    row.className = "cursor-pointer hover:bg-slate-50" +
      (customer.phone === selectedPhone ? " bg-slate-50" : "");
    appendCell(row, customer.name, CELL_CLASS);
    appendCell(row, customer.phone, CELL_CLASS);
    appendCell(row, formatMoney(customer.limit), NUMBER_CELL_CLASS);
    appendCell(row, formatMoney(khata.getBalance(customer.phone)), NUMBER_CELL_CLASS);
    row.appendChild(buildActionCell(customer));
    rows.appendChild(row);
  });

  if (empty) empty.hidden = customers.length > 0;
}

// R3b: newest date first, entries on the same date in the order they were added.
function renderHistory() {
  const body = document.getElementById("history-body");
  const empty = document.getElementById("history-empty");
  const nameSlot = document.getElementById("history-customer");
  if (!body) return;

  const customer = selectedPhone ? findCustomerData(selectedPhone) : null;
  clearNode(body);

  if (nameSlot) {
    nameSlot.textContent = customer ? customer.name + " - " + customer.phone : "";
  }

  if (!customer) {
    if (empty) {
      empty.hidden = false;
      empty.textContent = CONTENT.history.prompt;
    }
    return;
  }

  const entries = customer.entries.map(function (entry, index) {
    return { entry: entry, index: index };
  }).sort(function (a, b) {
    if (a.entry.date !== b.entry.date) return a.entry.date < b.entry.date ? 1 : -1;
    return a.index - b.index;
  });

  if (entries.length === 0) {
    if (empty) {
      empty.hidden = false;
      empty.textContent = CONTENT.history.empty;
    }
    return;
  }

  if (empty) empty.hidden = true;

  const table = document.createElement("table");
  table.className = "w-full text-left text-sm";

  const head = document.createElement("thead");
  head.className = "border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500";
  const headRow = document.createElement("tr");
  [
    { text: CONTENT.history.date, className: "py-2 pr-3 font-medium" },
    { text: CONTENT.history.type, className: "py-2 pr-3 font-medium" },
    { text: CONTENT.history.amount, className: "py-2 text-right font-medium" },
  ].forEach(function (cell) {
    const th = document.createElement("th");
    th.className = cell.className;
    th.textContent = cell.text;
    headRow.appendChild(th);
  });
  head.appendChild(headRow);
  table.appendChild(head);

  const rows = document.createElement("tbody");
  entries.forEach(function (item) {
    const row = document.createElement("tr");
    appendCell(row, item.entry.date, CELL_CLASS);
    appendCell(row, item.entry.type === "udhaar" ? CONTENT.history.udhaar : CONTENT.history.payment, CELL_CLASS);
    appendCell(row, formatMoney(item.entry.amount), NUMBER_CELL_CLASS);
    rows.appendChild(row);
  });
  table.appendChild(rows);
  body.appendChild(table);
}

function findCustomerData(phone) {
  return khata.getData().customers.find(function (customer) {
    return customer.phone === phone;
  }) || null;
}

// R8, R6a, R7: a refused delete says why in the list slot; a good delete saves and redraws.
function deleteCustomer(phone) {
  const result = khata.removeCustomer(phone);
  closeDeleteDialog();

  if (!result.ok) {
    showMessage("list", result.error, true);
    return;
  }

  if (!save()) {
    showMessage("list", CONTENT.messages.saveFailed, true);
    return;
  }

  if (selectedPhone === phone) selectedPhone = null;

  renderCustomers();
  renderHistory();
  showMessage("list", CONTENT.list.deleted, false);
}

// R8a: the dialog names the customer and asks before anything is removed.
function openDeleteDialog(phone) {
  const customer = findCustomerData(phone);
  const dialog = document.getElementById("delete-dialog");
  if (!customer || !dialog) return;

  pendingDeletePhone = customer.phone;

  const nameSlot = document.getElementById("delete-dialog-customer");
  if (nameSlot) nameSlot.textContent = customer.name + " - " + customer.phone;

  dialog.hidden = false;

  const cancel = document.getElementById("delete-cancel");
  if (cancel && cancel.focus) cancel.focus();
}

function closeDeleteDialog() {
  const dialog = document.getElementById("delete-dialog");
  if (dialog) dialog.hidden = true;
  pendingDeletePhone = null;
}

// R8a, R6a: Cancel and Escape remove nothing; Delete is the only way through.
function wireDeleteDialog() {
  const dialog = document.getElementById("delete-dialog");
  if (!dialog) return;

  const cancel = document.getElementById("delete-cancel");
  if (cancel) cancel.addEventListener("click", closeDeleteDialog);

  const confirm = document.getElementById("delete-confirm");
  if (confirm) {
    confirm.addEventListener("click", function () {
      if (pendingDeletePhone) deleteCustomer(pendingDeletePhone);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && pendingDeletePhone) closeDeleteDialog();
  });
}

// R3b: clicking a row opens that customer; the panel keeps the open customer after an add.
function wireCustomerList() {
  const rows = document.getElementById("customer-rows");
  if (!rows) return;

  rows.addEventListener("click", function (event) {
    const target = event.target;
    if (!target || !target.closest) return;

    const row = target.closest("tr");
    if (!row || !row.dataset || !row.dataset.phone) return;

    if (target.closest("[data-action='delete']")) {
      openDeleteDialog(row.dataset.phone);
      return;
    }

    selectedPhone = row.dataset.phone;
    renderCustomers();
    renderHistory();
  });
}

// Shared by the three forms: 11 digits, then the rule, then saving.
function handleSubmit(formName, form, action, successText) {
  const phoneInput = form.elements["phone"];
  const phone = phoneInput ? phoneInput.value : "";

  if (phoneDigitCount(phone) !== 11) {
    showMessage(formName, CONTENT.messages.phoneError, true);
    return;
  }

  const result = action(phone);
  if (!result.ok) {
    showMessage(formName, result.error, true);
    return;
  }

  if (!save()) {
    showMessage(formName, CONTENT.messages.saveFailed, true);
    return;
  }

  form.reset();
  setDateToToday(form);
  renderCustomers();
  renderHistory();
  showMessage(formName, successText, false);
}

function setDateToToday(form) {
  const dateInput = form.elements["date"];
  if (dateInput) dateInput.value = todayText();
}

// R1, R1a, R1c, R6a, R7
function wireCustomerForm() {
  const form = document.getElementById("customer-form");
  if (!form) return;

  filterPhoneInput(form.elements["phone"]);

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = form.elements["name"].value;
    const limit = form.elements["limit"].value;

    handleSubmit("customer", form, function (phone) {
      return khata.addCustomer({ name: name, phone: phone, limit: limit });
    }, CONTENT.customerForm.success);
  });
}

// R2a, R3a, R3e, R4, R4a, R6, R6a
function wireUdhaarForm() {
  const form = document.getElementById("udhaar-form");
  if (!form) return;

  filterPhoneInput(form.elements["phone"]);

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const amount = form.elements["amount"].value;
    const date = form.elements["date"].value;

    handleSubmit("udhaar", form, function (phone) {
      return khata.addUdhaar(phone, amount, date);
    }, CONTENT.udhaarForm.success);
  });
}

// R2a, R3a, R3e, R4a, R5, R6, R6a
function wirePaymentForm() {
  const form = document.getElementById("payment-form");
  if (!form) return;

  filterPhoneInput(form.elements["phone"]);

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const amount = form.elements["amount"].value;
    const date = form.elements["date"].value;

    handleSubmit("payment", form, function (phone) {
      return khata.addPayment(phone, amount, date);
    }, CONTENT.paymentForm.success);
  });
}

function start() {
  paintStaticText();
  load();

  wireCustomerForm();
  wireUdhaarForm();
  wirePaymentForm();
  wireCustomerList();
  wireDeleteDialog();

  const udhaarForm = document.getElementById("udhaar-form");
  const paymentForm = document.getElementById("payment-form");
  if (udhaarForm) setDateToToday(udhaarForm);
  if (paymentForm) setDateToToday(paymentForm);

  renderCustomers();
  renderHistory();
}

start();
