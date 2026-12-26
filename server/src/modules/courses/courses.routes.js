const express = require('express');
const router = express.Router();
const coursesController = require('./courses.controller');
const { authenticateToken, optionalAuthenticate, authorizeRole } = require('../../middlewares/authMiddleware');

// --- Các route công khai / tĩnh (đặt TRƯỚC /:id để tránh bị bắt nhầm) ---

// Lấy danh sách khóa học công khai (kèm trạng thái đã đăng ký nếu là sinh viên đang đăng nhập)
router.get('/', optionalAuthenticate, coursesController.getCourses);

// Danh sách khóa học của giảng viên đang đăng nhập
router.get(
  '/instructor/my-courses',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.getInstructorCourses
);

// Danh sách bài nộp để chấm điểm (Giảng viên)
router.get(
  '/instructor/submissions',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.getInstructorSubmissions
);

// Danh sách khóa học sinh viên đã đăng ký
router.get(
  '/student/my-courses',
  authenticateToken,
  authorizeRole('STUDENT'),
  coursesController.getStudentCourses
);

// Chấm điểm bài nộp của sinh viên (Giảng viên)
router.put(
  '/submissions/:submissionId/grade',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.gradeSubmission
);

// CRUD Chương mục (Giảng viên)
router.put(
  '/modules/:moduleId',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.updateModule
);
router.delete(
  '/modules/:moduleId',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.deleteModule
);

// CRUD Bài giảng (Giảng viên)
router.post(
  '/lessons',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.addLesson
);
router.put(
  '/lessons/:lessonId',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.updateLesson
);
router.delete(
  '/lessons/:lessonId',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.deleteLesson
);

// CRUD Bài tập (Giảng viên)
router.post(
  '/assignments',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.addAssignment
);
router.put(
  '/assignments/:assignmentId',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.updateAssignment
);
router.delete(
  '/assignments/:assignmentId',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.deleteAssignment
);

// Tạo khóa học mới (Giảng viên)
router.post(
  '/',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.createCourse
);

// --- Các route theo mã khóa học /:id ---

router.get('/:id', authenticateToken, coursesController.getCourseDetail);

router.put(
  '/:id',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.updateCourse
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.deleteCourse
);

// Danh sách sinh viên đã đăng ký khóa học (Giảng viên)
router.get(
  '/:id/students',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.getCourseStudents
);

// Thêm chương mục vào khóa học (Giảng viên)
router.post(
  '/:id/modules',
  authenticateToken,
  authorizeRole('INSTRUCTOR'),
  coursesController.addModule
);

// Đăng ký & Hủy đăng ký khóa học (Sinh viên)
router.post(
  '/:id/enroll',
  authenticateToken,
  authorizeRole('STUDENT'),
  coursesController.enrollCourse
);
router.delete(
  '/:id/enroll',
  authenticateToken,
  authorizeRole('STUDENT'),
  coursesController.unenrollCourse
);

// Chứng chỉ hoàn thành khóa học (Sinh viên đạt 100%)
router.get(
  '/:id/certificate',
  authenticateToken,
  authorizeRole('STUDENT'),
  coursesController.getCertificate
);

module.exports = router;
