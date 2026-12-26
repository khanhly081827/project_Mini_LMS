const lessonsService = require('./lessons.service');
const { isPositiveInt } = require('../../utils/validators');

async function getLessons(req, res, next) {
  try {
    const { courseId } = req.query;
    if (!isPositiveInt(courseId)) {
      return res.status(400).json({
        success: false,
        message: 'Tham số courseId không hợp lệ'
      });
    }

    const lessons = await lessonsService.getLessonsByCourseId(Number(courseId));
    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách bài học thành công',
      data: lessons
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Đánh dấu / bỏ đánh dấu hoàn thành bài học (lưu thẳng MySQL)
 * Endpoint: POST /api/lessons/:lessonId/progress
 */
async function updateLessonProgress(req, res, next) {
  try {
    const { lessonId } = req.params;
    const { isCompleted } = req.body;

    if (!isPositiveInt(lessonId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài học không hợp lệ'
      });
    }

    const lesson = await lessonsService.findLessonWithCourse(Number(lessonId));
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài học'
      });
    }

    const enrollment = await lessonsService.checkStudentEnrollment(req.user.id, lesson.course_id);
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'Bạn cần đăng ký khóa học này trước khi lưu tiến độ học tập'
      });
    }

    const result = await lessonsService.upsertLessonProgress({
      studentId: req.user.id,
      lessonId: Number(lessonId),
      courseId: lesson.course_id,
      isCompleted: Boolean(isCompleted)
    });

    return res.status(200).json({
      success: true,
      message: result.progressPercent === 100
        ? 'Chúc mừng! Bạn đã hoàn thành 100% khóa học!'
        : (result.isCompleted ? 'Đã đánh dấu hoàn thành bài học' : 'Đã hủy đánh dấu hoàn thành bài học'),
      data: result
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getLessons,
  updateLessonProgress
};
