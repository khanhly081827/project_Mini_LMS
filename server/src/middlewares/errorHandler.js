/**
 * Middleware bắt và xử lý lỗi tập trung chuẩn JSON cho toàn bộ ứng dụng
 */
function errorHandler(err, req, res, next) {
  console.error('[Error Details]:', err);

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'Dữ liệu đã tồn tại trong hệ thống'
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_BAD_FIELD_ERROR') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu tham chiếu không hợp lệ'
    });
  }

  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  const message = statusCode >= 500
    ? 'Đã xảy ra lỗi trên máy chủ, vui lòng thử lại sau'
    : (err.message || 'Yêu cầu không hợp lệ');

  return res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
}

module.exports = errorHandler;
