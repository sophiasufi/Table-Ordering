// lib/store.js

const MENU_ITEMS = [
  {
    id: "espresso",
    name: "Double Espresso",
    description: "Rich, bold double shot extracted from dark-roasted Arabica beans.",
    price: 450,
    tag: "Strong",
  },
  {
    id: "cappuccino",
    name: "Velvet Cappuccino",
    description: "Equal parts espresso, steamed milk, and airy micro-foam.",
    price: 650,
    tag: "Classic",
  },
  {
    id: "caramel-latte",
    name: "Iced Caramel Latte",
    description: "Chilled espresso over milk, ice, and house-made salted caramel.",
    price: 850,
    tag: "Bestseller",
  },
  {
    id: "mocha",
    name: "Belgian Dark Mocha",
    description: "Silky steamed milk blended with dark cocoa and a double espresso shot.",
    price: 800,
    tag: "Sweet",
  },
];

const MAX_QTY_PER_ITEM = 20;
export const PAYMENT_METHODS = ["Cash", "Card", "Online Transfer"];

// Generate initial state for Table 01 to Table 09
const createInitialTables = () => {
  const tables = {};
  for (let i = 1; i <= 9; i++) {
    const id = String(i).padStart(2, "0");
    tables[id] = {
      id,
      name: `Table ${id}`,
      status: "available", // "available" | "occupied"
      order: null, // { items: [], total: 0, createdAt: string }
    };
  }
  return tables;
};

// Persist across Next.js dev hot-reloads
if (!globalThis.__coffeeShopStore) {
  globalThis.__coffeeShopStore = {
    tables: createInitialTables(),
    payments: [], // Saved payment history records
  };
}

// Ensure payments array exists if store was already initialized in dev
if (!globalThis.__coffeeShopStore.payments) {
  globalThis.__coffeeShopStore.payments = [];
}

const store = globalThis.__coffeeShopStore;

export function getMenu() {
  return MENU_ITEMS;
}

export function getAllTables() {
  return Object.values(store.tables).sort((a, b) => a.id.localeCompare(b.id));
}

// Own-property lookup only, so ids like "constructor" or "__proto__" can't
// resolve to Object.prototype members.
function findTable(tableId) {
  return typeof tableId === "string" && Object.hasOwn(store.tables, tableId)
    ? store.tables[tableId]
    : null;
}

export function getTableById(tableId) {
  return findTable(tableId);
}

export function getPaymentHistory() {
  return [...store.payments].sort(
    (a, b) => new Date(b.paidAt) - new Date(a.paidAt)
  );
}

export function placeTableOrder(tableId, items) {
  const table = findTable(tableId);
  if (!table) {
    return { error: "Invalid table number.", status: 404 };
  }

  // Enforce 1 active order per table
  if (table.status === "occupied") {
    return {
      error: "This table already has an active order in progress.",
      status: 409,
    };
  }

  if (!Array.isArray(items)) {
    return { error: "Invalid order items.", status: 400 };
  }

  // Merge duplicates and sanitise quantities (whole numbers, 1..MAX_QTY).
  const merged = new Map();
  for (const item of items) {
    const qty = Number(item?.quantity);
    if (typeof item?.id !== "string" || !Number.isInteger(qty) || qty < 1) {
      continue;
    }
    merged.set(item.id, Math.min((merged.get(item.id) || 0) + qty, MAX_QTY_PER_ITEM));
  }

  const validatedItems = [];
  let total = 0;

  for (const [id, quantity] of merged) {
    const menuItem = MENU_ITEMS.find((m) => m.id === id);
    if (!menuItem) continue;
    const subtotal = menuItem.price * quantity;
    total += subtotal;
    validatedItems.push({
      id: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      quantity,
      subtotal,
    });
  }

  if (validatedItems.length === 0) {
    return { error: "Please select at least one coffee.", status: 400 };
  }

  table.status = "occupied";
  table.order = {
    items: validatedItems,
    total: Math.round(total),
    createdAt: new Date().toISOString(),
  };

  return { table, status: 201 };
}

export function completeTablePayment(tableId, paymentMethod = "Cash") {
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return { error: "Invalid payment method.", status: 400 };
  }

  const table = findTable(tableId);
  if (!table) {
    return { error: "Invalid table number.", status: 404 };
  }

  if (table.status !== "occupied" || !table.order) {
    return { error: "No active order found on this table.", status: 400 };
  }

  // Save completed payment record
  const paymentRecord = {
    id: `PAY-${Date.now().toString(36).toUpperCase()}-${tableId}`,
    tableId: table.id,
    tableName: table.name,
    items: table.order.items,
    total: table.order.total,
    currency: "PKR",
    paymentMethod,
    orderedAt: table.order.createdAt,
    paidAt: new Date().toISOString(),
  };

  store.payments.unshift(paymentRecord);

  // Reset table so the next customer can order
  table.status = "available";
  table.order = null;

  return { table, payment: paymentRecord, status: 200 };
}