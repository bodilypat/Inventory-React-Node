/*
 * Inventory Management System
 * Dashboard business rules and transactions
 * Backend/src/services/dashboard.service.js
 */

/**
 * Dashboard service.
 *
 * The caller supplies the database handle. This keeps the service usable with
 * mysql/mysql2 pools and makes database connections easy to mock in tests.
 */

const LOW_STOCK_DEFAULT = 10;

function validateDatabase(db) {
  if (!db || typeof db.query !== "function") {
    throw new Error("A database connection or pool is required");
  }
}

async function query(db, sql, params = []) {
  if (typeof db.execute === "function") {
    return db.execute(sql, params);
  }
  return db.query(sql, params);
}

function resultRows(result) {
  return Array.isArray(result) ? result[0] : result.rows || [];
}

async function getDashboardStats(db, options = {}) {
  validateDatabase(db);

  const lowStockThreshold = Number.isInteger(options.lowStockThreshold)
    ? options.lowStockThreshold
    : LOW_STOCK_DEFAULT;

  const [summaryResult, categoryResult, lowStockResult] = await Promise.all([
    query(db, `
      SELECT
        COUNT(*) AS total_products,
        COALESCE(SUM(quantity), 0) AS total_stock_units,
        COALESCE(SUM(quantity * unit_price), 0) AS inventory_value,
        COUNT(CASE WHEN quantity = 0 THEN 1 END) AS out_of_stock_products
      FROM products
    `),
    query(db, `
      SELECT c.id, c.name, COUNT(p.id) AS product_count,
             COALESCE(SUM(p.quantity), 0) AS stock_units
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id, c.name
      ORDER BY c.name
    `),
    query(db, `
      SELECT COUNT(*) AS low_stock_products
      FROM products
      WHERE quantity > 0 AND quantity <= ?
    `, [lowStockThreshold]),
  ]);

  const summary = resultRows(summaryResult)[0] || {};

  return {
    totalProducts: Number(summary.total_products || 0),
    totalStockUnits: Number(summary.total_stock_units || 0),
    inventoryValue: Number(summary.inventory_value || 0),
    outOfStockProducts: Number(summary.out_of_stock_products || 0),
    lowStockProducts: Number((resultRows(lowStockResult)[0] || {}).low_stock_products || 0),
    categories: resultRows(categoryResult).map((row) => ({
      id: row.id,
      name: row.name,
      productCount: Number(row.product_count || 0),
      stockUnits: Number(row.stock_units || 0),
    })),
  };
}

async function getLowStockItems(db, options = {}) {
  validateDatabase(db);

  const threshold = Number.isInteger(options.threshold)
    ? options.threshold
    : LOW_STOCK_DEFAULT;
  const limit = Number.isInteger(options.limit) && options.limit > 0
    ? options.limit
    : 50;

  const result = await query(db, `
    SELECT p.id, p.name, p.sku, p.quantity, p.unit_price,
           c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.quantity <= ?
    ORDER BY p.quantity ASC, p.name ASC
    LIMIT ?
  `, [threshold, limit]);

  return resultRows(result).map((row) => ({
    id: row.id,
    name: row.name,
    sku: row.sku,
    quantity: Number(row.quantity || 0),
    unitPrice: Number(row.unit_price || 0),
    categoryName: row.category_name || null,
  }));
}

async function getRecentTransactions(db, options = {}) {
  validateDatabase(db);

  const limit = Number.isInteger(options.limit) && options.limit > 0
    ? options.limit
    : 20;

  const result = await query(db, `
    SELECT t.id, t.type, t.quantity, t.reference, t.notes, t.created_at,
           p.id AS product_id, p.name AS product_name, p.sku
    FROM inventory_transactions t
    LEFT JOIN products p ON p.id = t.product_id
    ORDER BY t.created_at DESC
    LIMIT ?
  `, [limit]);

  return resultRows(result).map((row) => ({
    id: row.id,
    type: row.type,
    quantity: Number(row.quantity || 0),
    reference: row.reference || null,
    notes: row.notes || null,
    createdAt: row.created_at,
    product: {
      id: row.product_id,
      name: row.product_name,
      sku: row.sku,
    },
  }));
}

async function getTopProducts(db, options = {}) {
  validateDatabase(db);

  const limit = Number.isInteger(options.limit) && options.limit > 0
    ? options.limit
    : 10;

  const result = await query(db, `
    SELECT p.id, p.name, p.sku,
           COALESCE(SUM(CASE WHEN t.type = 'OUT' THEN t.quantity ELSE 0 END), 0) AS units_out,
           COALESCE(SUM(CASE WHEN t.type = 'OUT' THEN t.quantity * p.unit_price ELSE 0 END), 0) AS sales_value
    FROM products p
    LEFT JOIN inventory_transactions t ON t.product_id = p.id
    GROUP BY p.id, p.name, p.sku, p.unit_price
    HAVING units_out > 0
    ORDER BY units_out DESC
    LIMIT ?
  `, [limit]);

  return resultRows(result).map((row) => ({
    id: row.id,
    name: row.name,
    sku: row.sku,
    unitsOut: Number(row.units_out || 0),
    salesValue: Number(row.sales_value || 0),
  }));
}

async function getDashboardOverview(db, options = {}) {
  const [stats, lowStock, recentTransactions, topProducts] = await Promise.all([
    getDashboardStats(db, options),
    getLowStockItems(db, options),
    getRecentTransactions(db, options),
    getTopProducts(db, options),
  ]);

  return { stats, lowStock, recentTransactions, topProducts };
}

async function withTransaction(db, operation) {
  validateDatabase(db);

  if (typeof db.getConnection !== "function") {
    throw new Error("The database handle must support getConnection() for transactions");
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getDashboardStats,
  getLowStockItems,
  getRecentTransactions,
  getTopProducts,
  getDashboardOverview,
  withTransaction,
};

module.exports.default = module.exports;

