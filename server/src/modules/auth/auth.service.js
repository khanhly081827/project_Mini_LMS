const pool = require('../../config/db');

/**
 * Tìm người dùng theo email (phục vụ đăng nhập & kiểm tra trùng email)
 * Sử dụng Parameterized Query 100% để chống SQL Injection
 */
async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, password, role, avatar_url, created_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

/**
 * Tìm người dùng theo ID (không trả password)
 */
async function findUserById(id) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, role, avatar_url, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

/**
 * Tìm người dùng theo ID kèm password hash (phục vụ đổi mật khẩu)
 */
async function findUserWithPasswordById(id) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, password, role, avatar_url FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

/**
 * Tạo người dùng mới trong bảng users
 */
async function createUser({ fullName, email, passwordHash, role, avatarUrl }) {
  const [result] = await pool.execute(
    `INSERT INTO users (full_name, email, password, role, avatar_url)
     VALUES (?, ?, ?, ?, ?)`,
    [fullName, email, passwordHash, role, avatarUrl || null]
  );
  return result.insertId;
}

/**
 * Cập nhật thông tin hồ sơ người dùng (Họ tên, ảnh đại diện)
 */
async function updateUserProfile({ id, fullName, avatarUrl }) {
  const [result] = await pool.execute(
    `UPDATE users
     SET full_name = ?, avatar_url = ?
     WHERE id = ?`,
    [fullName, avatarUrl || null, id]
  );
  return result.affectedRows > 0;
}

/**
 * Cập nhật mật khẩu người dùng
 */
async function updateUserPassword({ id, passwordHash }) {
  const [result] = await pool.execute(
    `UPDATE users
     SET password = ?
     WHERE id = ?`,
    [passwordHash, id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  findUserByEmail,
  findUserById,
  findUserWithPasswordById,
  createUser,
  updateUserProfile,
  updateUserPassword
};
