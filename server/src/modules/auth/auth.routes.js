const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { authenticateToken } = require('../../middlewares/authMiddleware');

// Đăng ký tài khoản mới (Public)
router.post('/register', authController.register);

// Đăng nhập hệ thống (Public)
router.post('/login', authController.login);

// Lấy thông tin người dùng đang đăng nhập (Protected)
router.get('/me', authenticateToken, authController.getMe);

// Cập nhật hồ sơ cá nhân (Protected)
router.put('/profile', authenticateToken, authController.updateProfile);

// Đổi mật khẩu (Protected)
router.put('/change-password', authenticateToken, authController.changePassword);

module.exports = router;
