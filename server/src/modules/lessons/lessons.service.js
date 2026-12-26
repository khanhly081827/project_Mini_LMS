const pool = require('../../config/db');

async function getLessonsByCourseId(courseId) {
  const [rows] = await pool.execute(
    `SELECT l.id, l.module_id, l.title, l.content, l.video_url, l.order_index, m.title AS module_title
     FROM lessons l
     JOIN modules m ON l.module_id = m.id
     WHERE m.course_id = ?
     ORDER BY m.order_index ASC, l.order_index ASC`,
    [courseId]
  );
  return rows;
}

async function findLessonWithCourse(lessonId) {
  const [rows] = await pool.execute(
    `SELECT l.id, l.module_id, l.title, m.course_id
     FROM lessons l
     JOIN modules m ON l.module_id = m.id
     WHERE l.id = ? LIMIT 1`,
    [lessonId]
  );
  return rows[0] || null;
}

async function checkStudentEnrollment(studentId, courseId) {
  const [rows] = await pool.execute(
    `SELECT id, status FROM enrollments
     WHERE student_id = ? AND course_id = ? AND status != 'DROPPED'
     LIMIT 1`,
    [studentId, courseId]
  );
  return rows[0] || null;
}

/**
 * Lưu / cập nhật tiến độ hoàn thành bài học trong bảng lesson_progress
 * và đồng bộ trạng thái COMPLETED / ACTIVE trong bảng enrollments
 */
async function upsertLessonProgress({ studentId, lessonId, courseId, isCompleted }) {
  const completedFlag = isCompleted ? 1 : 0;
  const completedAt = isCompleted ? new Date() : null;

  await pool.execute(
    `INSERT INTO lesson_progress (student_id, lesson_id, is_completed, completed_at)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       is_completed = VALUES(is_completed),
       completed_at = VALUES(completed_at)`,
    [studentId, lessonId, completedFlag, completedAt]
  );

  // Tính lại tổng số bài và số bài đã hoàn thành của khóa học
  const [[counts]] = await pool.execute(
    `SELECT
       (SELECT COUNT(*) FROM lessons l
        JOIN modules m ON l.module_id = m.id
        WHERE m.course_id = ?) AS total_lessons,
       (SELECT COUNT(*) FROM lesson_progress lp
        JOIN lessons l ON lp.lesson_id = l.id
        JOIN modules m ON l.module_id = m.id
        WHERE m.course_id = ? AND lp.student_id = ? AND lp.is_completed = 1) AS completed_lessons,
       (SELECT MAX(lp.completed_at) FROM lesson_progress lp
        JOIN lessons l ON lp.lesson_id = l.id
        JOIN modules m ON l.module_id = m.id
        WHERE m.course_id = ? AND lp.student_id = ? AND lp.is_completed = 1) AS last_completed_at`,
    [courseId, courseId, studentId, courseId, studentId]
  );

  const totalLessons = Number(counts.total_lessons) || 0;
  const completedLessons = Number(counts.completed_lessons) || 0;
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const newStatus = totalLessons > 0 && completedLessons >= totalLessons ? 'COMPLETED' : 'ACTIVE';
  await pool.execute(
    `UPDATE enrollments SET status = ? WHERE student_id = ? AND course_id = ?`,
    [newStatus, studentId, courseId]
  );

  return {
    lessonId,
    isCompleted: Boolean(completedFlag),
    completedAt: completedAt ? completedAt.toISOString() : null,
    completedLessons,
    totalLessons,
    progressPercent,
    courseCompletedAt: progressPercent === 100 ? counts.last_completed_at : null
  };
}

module.exports = {
  getLessonsByCourseId,
  findLessonWithCourse,
  checkStudentEnrollment,
  upsertLessonProgress
};
