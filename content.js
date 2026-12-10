// content.js: every user-facing word on the page lives here.
// logic.js never reads this file, because tests.html does not load it.

const CONTENT = {
  title: "Mini Khata",

  header: {
    title: "Mini Khata",
    subtitle: "Udhaar, payments and balances for every customer.",
  },

  money: {
    prefix: "Rs",
  },

  customerForm: {
    heading: "Add customer",
    nameLabel: "Name",
    namePlaceholder: "Ahmed",
    phoneLabel: "Phone",
    phonePlaceholder: "03001234567",
    phoneHint: "11 digits, no +",
    limitLabel: "Udhaar limit",
    limitPlaceholder: "5000",
    submit: "Add customer",
    success: "Customer added.",
  },

  udhaarForm: {
    heading: "Add udhaar",
    phoneLabel: "Phone",
    phonePlaceholder: "03001234567",
    amountLabel: "Amount",
    amountPlaceholder: "1500",
    dateLabel: "Date",
    submit: "Add udhaar",
    success: "Udhaar added.",
  },

  paymentForm: {
    heading: "Take payment",
    phoneLabel: "Phone",
    phonePlaceholder: "03001234567",
    amountLabel: "Amount",
    amountPlaceholder: "500",
    dateLabel: "Date",
    submit: "Take payment",
    success: "Payment saved.",
  },

  list: {
    heading: "Customers",
    name: "Name",
    phone: "Phone",
    limit: "Limit",
    balance: "Balance",
    empty: "No customers yet.",
    delete: "Delete",
    deleted: "Customer deleted.",
  },

  history: {
    heading: "History",
    empty: "No entries yet.",
    prompt: "Click a customer to see their entries.",
    date: "Date",
    type: "Type",
    amount: "Amount",
    udhaar: "Udhaar",
    payment: "Payment",
  },

  deleteDialog: {
    heading: "Delete customer?",
    warning: "This removes the customer and all their entries. It cannot be undone.",
    cancel: "Cancel",
    confirm: "Delete",
  },

  messages: {
    phoneError: "Phone must be exactly 11 digits.",
    saveFailed: "Could not save in this browser. A refresh would lose this change.",
  },
};
