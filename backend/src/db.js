/**
 * MySQL 连接池，供各路由执行 SQL
 * 需配置 .env：MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
 */
const mysql = require('mysql2/promise');

let pool = null;

function getPool() {
  if (pool) return pool;
  const host = process.env.MYSQL_HOST || 'localhost';
  const port = parseInt(process.env.MYSQL_PORT, 10) || 3306;
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'mediconnect';
  if (!password && user === 'root') {
    console.warn('[db] 未设置 MYSQL_PASSWORD，连接可能被拒绝。请在 backend/.env 中填写与 Navicat 相同的 MySQL 密码。');
  }
  pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
  });
  return pool;
}

/**
 * 执行 SQL，返回结果行（数组）
 * @param {string} sql - 预编译 SQL，用 ? 占位
 * @param {Array} params - 参数
 * @returns {Promise<Array>} rows
 */
async function query(sql, params = []) {
  const p = getPool();
  const [rows] = await p.query(sql, params);
  return Array.isArray(rows) ? rows : [];
}

/**
 * 执行 SQL，返回 [rows, result] 便于取 insertId 等
 */
async function execute(sql, params = []) {
  const p = getPool();
  return p.execute(sql, params);
}

module.exports = { query, execute, getPool };
