const express = require('express');
const router = express.Router();
const lessonsController = require('./lessons.controller');
const { authenticateToken, authorizeRole } = require('../../middlewares/authMiddleware');

// Lấy danh sách bài học thuộc khóa học (Protected)
router.get('/', authenticateToken, lessonsController.getLessons);

// Lưu tiến độ hoàn thành bài học (Protected: STUDENT)
router.post(
  '/:lessonId/progress',
  authenticateToken,
  authorizeRole('STUDENT'),
  lessonsController.updateLessonProgress
);

module.exports = router;
