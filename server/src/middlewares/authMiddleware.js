const jwt = require('jsonwebtoken');

/**
 * Lấy JWT secret từ biến môi trường
 */
function getJwtSecret() {
  return process.env.JWT_SECRET;
}

/**
 * Middleware xác thực JSON Web Token từ Authorization Header (Bearer token)
 */
function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập để tiếp tục truy cập'
      });
    }

    const secret = getJwtSecret();
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'Máy chủ chưa cấu hình JWT_SECRET'
      });
    }

    jwt.verify(token, secret, (err, decoded) => {
      if (err) {
        if (err.name === 'TokenExpiredError') {
          return res.status(401).json({
            success: false,
            message: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại'
          });
        }
        return res.status(401).json({
          success: false,
          message: 'Mã xác thực không hợp lệ'
        });
      }

      req.user = decoded; // { id, email, role, full_name, iat, exp }
      return next();
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Middleware xác thực tùy chọn (gắn req.user nếu có token hợp lệ, không chặn request public)
 */
function optionalAuthenticate(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    const secret = getJwtSecret();

    if (!token || !secret) {
      req.user = null;
      return next();
    }

    jwt.verify(token, secret, (err, decoded) => {
      req.user = err ? null : decoded;
      return next();
    });
  } catch {
    req.user = null;
    return next();
  }
}

/**
 * Middleware phân quyền người dùng theo vai trò (Role-Based Access Control)
 * @param  {...string} roles - Danh sách vai trò được phép (ví dụ: 'INSTRUCTOR', 'STUDENT')
 */
function authorizeRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền thực hiện thao tác này'
      });
    }
    return next();
  };
}

module.exports = {
  authenticateToken,
  optionalAuthenticate,
  authorizeRole
};
