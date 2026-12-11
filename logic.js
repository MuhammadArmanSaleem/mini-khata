// logic.js: the rules only.
// No page, no localStorage, no content.js. Errors are plain English.

// R1a: comparisons use the digits only, so "0300-1", "0300 1" and "03001" match.
function normalizePhone(value) {
  return String(value == null ? "" : value).replace(/[\s-]/g, "");
}

// R1a: only digits, spaces and dashes may appear.
function isPhoneText(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!/^[0-9\s-]+$/.test(trimmed)) return false;
  return trimmed.replace(/\D/g, "").length >= 5; // R1c: logic.js stays at 5, the page demands 11
}

// R1b: at least one letter, no digits, no symbols.
function isNameText(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed === "") return false;
  if (/\d/.test(trimmed)) return false;
  if (!/^[\p{L}\s]+$/u.test(trimmed)) return false;
  return /\p{L}/u.test(trimmed);
}

// R2a, R2b: spaces and commas are allowed, decimals and zero are not.
// Returns a number, or null when the text is not a whole number above 0.
function toWholeRupees(value) {
  if (value == null) return null;
  if (typeof value !== "string" && typeof value !== "number") return null;

  const text = String(value).replace(/[\s,]/g, "");
  if (!/^[0-9]+$/.test(text)) return null;

  const amount = Number(text);
  if (!Number.isSafeInteger(amount)) return null;
  if (amount <= 0) return null;
  return amount;
}

function isWholeRupees(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

// R3e: a real calendar date in 2026-12-09 form. The round trip refuses 2026-02-30.
function isRealDate(value) {
  if (typeof value !== "string") return false;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

// R7b: saved data is only trusted when it is version 1 and every part is valid.
function isValidEntry(entry) {
  if (!entry || typeof entry !== "object") return false;
  if (entry.type !== "udhaar" && entry.type !== "payment") return false;
  if (!isWholeRupees(entry.amount)) return false;
  return isRealDate(entry.date);
}

function isValidCustomer(customer) {
  if (!customer || typeof customer !== "object") return false;
  if (!isNameText(customer.name)) return false;
  if (!isPhoneText(customer.phone)) return false;
  if (!isWholeRupees(customer.limit)) return false;
  if (!Array.isArray(customer.entries)) return false;
  return customer.entries.every(isValidEntry);
}

function isValidSavedData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  if (data.version !== 1) return false;
  if (!Array.isArray(data.customers)) return false;
  if (!data.customers.every(isValidCustomer)) return false;

  const seen = {};
  return data.customers.every(function (customer) {
    const key = normalizePhone(customer.phone);
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

function copyCustomer(customer) {
  return {
    name: customer.name.trim(),
    phone: customer.phone.trim(),
    limit: customer.limit,
    entries: customer.entries.map(function (entry) {
      return { type: entry.type, amount: entry.amount, date: entry.date.trim() };
    })
  };
}

function createKhata(savedData) {
  // R7b: broken or foreign data starts empty instead of crashing.
  const customers = isValidSavedData(savedData) ? savedData.customers.map(copyCustomer) : [];

  function findCustomer(phone) {
    const key = normalizePhone(phone);
    if (key === "") return null;
    return customers.find(function (customer) {
      return normalizePhone(customer.phone) === key;
    }) || null;
  }

  // R1, R1a, R1b, R2b
  function addCustomer(data) {
    const input = data || {};
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const phone = typeof input.phone === "string" ? input.phone.trim() : "";
    const limit = toWholeRupees(input.limit);

    if (!isNameText(name)) {
      return { ok: false, error: "Name must be letters only, at least one letter." };
    }
    if (!isPhoneText(phone)) {
      return { ok: false, error: "Phone must be at least 5 digits, using digits, spaces, dashes or a leading +." };
    }
    if (limit === null) {
      return { ok: false, error: "Limit must be a whole number of rupees, 1 or more." };
    }
    if (findCustomer(phone)) {
      return { ok: false, error: "A customer with this phone number already exists." };
    }

    customers.push({ name: name, phone: phone, limit: limit, entries: [] });
    return { ok: true };
  }

  // R3, R4b
  function getBalance(phone) {
    const customer = findCustomer(phone);
    if (!customer) return 0;

    return customer.entries.reduce(function (total, entry) {
      return entry.type === "udhaar" ? total + entry.amount : total - entry.amount;
    }, 0);
  }

  // R1a, R2a, R3a, R3e, R4, R4a, R6
  function addUdhaar(phone, amount, date) {
    const customer = findCustomer(phone);
    if (!customer) return { ok: false, error: "No customer with this phone number." };

    const rupees = toWholeRupees(amount);
    if (rupees === null) {
      return { ok: false, error: "Amount must be a whole number of rupees, 1 or more." };
    }

    if (!isRealDate(date)) {
      return { ok: false, error: "Date must be a real date, like 2026-12-09." };
    }

    if (getBalance(customer.phone) + rupees > customer.limit) {
      return { ok: false, error: "This udhaar would take the balance above the customer's limit." };
    }

    customer.entries.push({ type: "udhaar", amount: rupees, date: date.trim() });
    return { ok: true };
  }

  // R2a, R3a, R3e, R4a, R5, R6
  function addPayment(phone, amount, date) {
    const customer = findCustomer(phone);
    if (!customer) return { ok: false, error: "No customer with this phone number." };

    const rupees = toWholeRupees(amount);
    if (rupees === null) {
      return { ok: false, error: "Amount must be a whole number of rupees, 1 or more." };
    }

    if (!isRealDate(date)) {
      return { ok: false, error: "Date must be a real date, like 2026-12-09." };
    }

    if (rupees > getBalance(customer.phone)) {
      return { ok: false, error: "A payment cannot be more than the balance." };
    }

    customer.entries.push({ type: "payment", amount: rupees, date: date.trim() });
    return { ok: true };
  }

  // R8, R4a
  function removeCustomer(phone) {
    const customer = findCustomer(phone);
    if (!customer) return { ok: false, error: "No customer with this phone number." };

    if (getBalance(customer.phone) !== 0) {
      return { ok: false, error: "A customer with a balance above 0 cannot be deleted." };
    }

    customers.splice(customers.indexOf(customer), 1);
    return { ok: true };
  }

  // R7a: a deep copy, so nothing outside can change the saved data by reference.
  function getData() {
    return { version: 1, customers: customers.map(copyCustomer) };
  }

  return {
    addCustomer: addCustomer,
    addUdhaar: addUdhaar,
    addPayment: addPayment,
    getBalance: getBalance,
    removeCustomer: removeCustomer,
    getData: getData
  };
}
