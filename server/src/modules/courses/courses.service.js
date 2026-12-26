const pool = require('../../config/db');

/**
 * Lấy danh sách tất cả các khóa học công khai (PUBLISHED), kèm bộ lọc tìm kiếm và thống kê thật
 */
async function getAllCourses({ search = '', studentId = null } = {}) {
  const params = [];
  let sql = `
    SELECT c.id, c.instructor_id, c.title, c.description, c.thumbnail_url, c.status, c.created_at,
           u.full_name AS instructor_name,
           (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
           (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count,
           (SELECT COUNT(*) FROM assignments a JOIN lessons l ON a.lesson_id = l.id JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS assignment_count,
           (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status != 'DROPPED') AS student_count
  `;

  if (studentId) {
    sql += `,
           EXISTS(
             SELECT 1 FROM enrollments e
             WHERE e.course_id = c.id AND e.student_id = ? AND e.status != 'DROPPED'
           ) AS is_enrolled,
           (SELECT COUNT(*) FROM lesson_progress lp
            JOIN lessons l ON lp.lesson_id = l.id
            JOIN modules m ON l.module_id = m.id
            WHERE m.course_id = c.id AND lp.student_id = ? AND lp.is_completed = 1) AS completed_lessons
    `;
    params.push(studentId, studentId);
  }

  sql += `
    FROM courses c
    JOIN users u ON c.instructor_id = u.id
    WHERE c.status = 'PUBLISHED'
  `;

  if (search && search.trim()) {
    const like = `%${search.trim()}%`;
    sql += ` AND (c.title LIKE ? OR c.description LIKE ? OR u.full_name LIKE ?)`;
    params.push(like, like, like);
  }

  sql += ` ORDER BY c.created_at DESC, c.id DESC`;

  const [rows] = await pool.execute(sql, params);

  return rows.map((row) => {
    const totalLessons = Number(row.lesson_count) || 0;
    const completedLessons = Number(row.completed_lessons) || 0;
    return {
      ...row,
      module_count: Number(row.module_count) || 0,
      lesson_count: totalLessons,
      assignment_count: Number(row.assignment_count) || 0,
      student_count: Number(row.student_count) || 0,
      is_enrolled: Boolean(row.is_enrolled),
      completed_lessons: completedLessons,
      progress_percent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
    };
  });
}

/**
 * Lấy danh sách khóa học do một giảng viên cụ thể phụ trách (cả PUBLISHED và DRAFT)
 */
async function getCoursesByInstructor(instructorId) {
  const [rows] = await pool.execute(
    `SELECT c.id, c.instructor_id, c.title, c.description, c.thumbnail_url, c.status, c.created_at, c.updated_at,
            u.full_name AS instructor_name,
            (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
            (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count,
            (SELECT COUNT(*) FROM assignments a JOIN lessons l ON a.lesson_id = l.id JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS assignment_count,
            (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status != 'DROPPED') AS student_count
     FROM courses c
     JOIN users u ON c.instructor_id = u.id
     WHERE c.instructor_id = ?
     ORDER BY c.created_at DESC, c.id DESC`,
    [instructorId]
  );

  return rows.map((row) => ({
    ...row,
    module_count: Number(row.module_count) || 0,
    lesson_count: Number(row.lesson_count) || 0,
    assignment_count: Number(row.assignment_count) || 0,
    student_count: Number(row.student_count) || 0
  }));
}

/**
 * Lấy danh sách khóa học sinh viên đã đăng ký kèm tiến độ học tập thật
 */
async function getEnrolledCoursesByStudent(studentId) {
  const [rows] = await pool.execute(
    `SELECT c.id, c.instructor_id, c.title, c.description, c.thumbnail_url, c.status,
            u.full_name AS instructor_name,
            e.id AS enrollment_id, e.enrolled_at, e.status AS enrollment_status,
            (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
            (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS total_lessons,
            (SELECT COUNT(*) FROM lesson_progress lp
             JOIN lessons l ON lp.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = c.id AND lp.student_id = ? AND lp.is_completed = 1) AS completed_lessons,
            (SELECT MAX(lp.completed_at) FROM lesson_progress lp
             JOIN lessons l ON lp.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = c.id AND lp.student_id = ? AND lp.is_completed = 1) AS last_completed_at,
            (SELECT COUNT(*) FROM assignments a
             JOIN lessons l ON a.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = c.id) AS assignment_count,
            (SELECT COUNT(DISTINCT s.assignment_id) FROM submissions s
             JOIN assignments a ON s.assignment_id = a.id
             JOIN lessons l ON a.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = c.id AND s.student_id = ?) AS submitted_count
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     JOIN users u ON c.instructor_id = u.id
     WHERE e.student_id = ? AND e.status != 'DROPPED'
     ORDER BY e.enrolled_at DESC, e.id DESC`,
    [studentId, studentId, studentId, studentId]
  );

  return rows.map((row) => {
    const totalLessons = Number(row.total_lessons) || 0;
    const completedLessons = Number(row.completed_lessons) || 0;
    const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    return {
      ...row,
      module_count: Number(row.module_count) || 0,
      total_lessons: totalLessons,
      completed_lessons: completedLessons,
      assignment_count: Number(row.assignment_count) || 0,
      submitted_count: Number(row.submitted_count) || 0,
      progress_percent: progressPercent,
      completed_at: progressPercent === 100 ? row.last_completed_at : null
    };
  });
}

/**
 * Lấy thông tin cơ bản khóa học theo ID
 */
async function findCourseById(courseId) {
  const [rows] = await pool.execute(
    `SELECT id, instructor_id, title, description, thumbnail_url, status, created_at
     FROM courses WHERE id = ? LIMIT 1`,
    [courseId]
  );
  return rows[0] || null;
}

/**
 * Lấy chi tiết khóa học bao gồm toàn bộ chương, bài giảng, bài tập và (nếu là sinh viên) tiến độ & bài nộp thật
 */
async function findCourseDetailById(courseId, viewer = null) {
  const [courseRows] = await pool.execute(
    `SELECT c.id, c.instructor_id, c.title, c.description, c.thumbnail_url, c.status, c.created_at,
            u.full_name AS instructor_name, u.email AS instructor_email,
            (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status != 'DROPPED') AS student_count
     FROM courses c
     JOIN users u ON c.instructor_id = u.id
     WHERE c.id = ? LIMIT 1`,
    [courseId]
  );

  const course = courseRows[0];
  if (!course) return null;

  course.student_count = Number(course.student_count) || 0;

  const [modules] = await pool.execute(
    `SELECT id, course_id, title, order_index, created_at
     FROM modules
     WHERE course_id = ?
     ORDER BY order_index ASC, id ASC`,
    [courseId]
  );

  let totalLessons = 0;
  let completedLessons = 0;
  let lastCompletedAt = null;
  let enrollment = null;

  const isStudent = viewer && viewer.role === 'STUDENT';
  const progressMap = new Map();
  const submissionMap = new Map();

  if (isStudent) {
    const [enrollRows] = await pool.execute(
      `SELECT id, student_id, course_id, enrolled_at, status
       FROM enrollments
       WHERE student_id = ? AND course_id = ? AND status != 'DROPPED'
       LIMIT 1`,
      [viewer.id, courseId]
    );
    enrollment = enrollRows[0] || null;

    const [progressRows] = await pool.execute(
      `SELECT lp.lesson_id, lp.is_completed, lp.completed_at
       FROM lesson_progress lp
       JOIN lessons l ON lp.lesson_id = l.id
       JOIN modules m ON l.module_id = m.id
       WHERE m.course_id = ? AND lp.student_id = ?`,
      [courseId, viewer.id]
    );
    progressRows.forEach((p) => {
      progressMap.set(p.lesson_id, p);
    });

    const [subRows] = await pool.execute(
      `SELECT s.id, s.assignment_id, s.selected_answer, s.file_name, s.file_url,
              s.submitted_at, s.submit_status, s.score, s.feedback, s.graded_at
       FROM submissions s
       JOIN assignments a ON s.assignment_id = a.id
       JOIN lessons l ON a.lesson_id = l.id
       JOIN modules m ON l.module_id = m.id
       WHERE m.course_id = ? AND s.student_id = ?
       ORDER BY s.submitted_at DESC, s.id DESC`,
      [courseId, viewer.id]
    );
    subRows.forEach((s) => {
      if (!submissionMap.has(s.assignment_id)) {
        submissionMap.set(s.assignment_id, s);
      }
    });
  }

  if (modules.length > 0) {
    const moduleIds = modules.map((m) => m.id);
    const placeholders = moduleIds.map(() => '?').join(',');

    const [lessons] = await pool.execute(
      `SELECT id, module_id, title, content, video_url, order_index, created_at
       FROM lessons
       WHERE module_id IN (${placeholders})
       ORDER BY order_index ASC, id ASC`,
      moduleIds
    );

    totalLessons = lessons.length;

    let assignments = [];
    if (lessons.length > 0) {
      const lessonIds = lessons.map((l) => l.id);
      const lessonPlaceholders = lessonIds.map(() => '?').join(',');

      const [assignRows] = await pool.execute(
        `SELECT id, lesson_id, title, description, due_date, is_active, max_score, created_at
         FROM assignments
         WHERE lesson_id IN (${lessonPlaceholders})
         ORDER BY id ASC`,
        lessonIds
      );
      assignments = assignRows;
    }

    lessons.forEach((lesson) => {
      if (isStudent) {
        const prog = progressMap.get(lesson.id);
        lesson.is_completed = Boolean(prog && prog.is_completed);
        lesson.completed_at = prog ? prog.completed_at : null;
        if (lesson.is_completed) {
          completedLessons += 1;
          if (prog.completed_at && (!lastCompletedAt || new Date(prog.completed_at) > new Date(lastCompletedAt))) {
            lastCompletedAt = prog.completed_at;
          }
        }
      }

      lesson.assignments = assignments
        .filter((a) => a.lesson_id === lesson.id)
        .map((a) => ({
          ...a,
          submission: isStudent ? (submissionMap.get(a.id) || null) : null
        }));
    });

    modules.forEach((mod) => {
      mod.lessons = lessons.filter((l) => l.module_id === mod.id);
    });
  }

  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  course.modules = modules;
  course.total_lessons = totalLessons;
  if (isStudent) {
    course.is_enrolled = Boolean(enrollment);
    course.enrollment = enrollment;
    course.completed_lessons = completedLessons;
    course.progress_percent = progressPercent;
    course.completed_at = progressPercent === 100 && totalLessons > 0 ? lastCompletedAt : null;
  }

  return course;
}

/**
 * Tạo khóa học mới (Giảng viên)
 */
async function createCourse({ instructorId, title, description, thumbnailUrl, status }) {
  const [result] = await pool.execute(
    `INSERT INTO courses (instructor_id, title, description, thumbnail_url, status)
     VALUES (?, ?, ?, ?, ?)`,
    [instructorId, title, description || null, thumbnailUrl || null, status || 'PUBLISHED']
  );
  return result.insertId;
}

/**
 * Cập nhật thông tin khóa học
 */
async function updateCourse({ courseId, title, description, thumbnailUrl, status }) {
  const [result] = await pool.execute(
    `UPDATE courses
     SET title = ?, description = ?, thumbnail_url = ?, status = ?
     WHERE id = ?`,
    [title, description || null, thumbnailUrl || null, status, courseId]
  );
  return result.affectedRows > 0;
}

/**
 * Xóa khóa học
 */
async function deleteCourse(courseId) {
  const [result] = await pool.execute(
    `DELETE FROM courses WHERE id = ?`,
    [courseId]
  );
  return result.affectedRows > 0;
}

/**
 * Lấy danh sách sinh viên đã đăng ký khóa học kèm tiến độ học tập
 */
async function getEnrolledStudentsByCourse(courseId) {
  const [rows] = await pool.execute(
    `SELECT u.id AS student_id, u.full_name, u.email, u.avatar_url,
            e.id AS enrollment_id, e.enrolled_at, e.status AS enrollment_status,
            (SELECT COUNT(*) FROM lessons l
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = ?) AS total_lessons,
            (SELECT COUNT(*) FROM lesson_progress lp
             JOIN lessons l ON lp.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = ? AND lp.student_id = u.id AND lp.is_completed = 1) AS completed_lessons,
            (SELECT COUNT(DISTINCT s.assignment_id) FROM submissions s
             JOIN assignments a ON s.assignment_id = a.id
             JOIN lessons l ON a.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = ? AND s.student_id = u.id) AS submitted_count
     FROM enrollments e
     JOIN users u ON e.student_id = u.id
     WHERE e.course_id = ? AND e.status != 'DROPPED'
     ORDER BY e.enrolled_at DESC`,
    [courseId, courseId, courseId, courseId]
  );

  return rows.map((row) => {
    const totalLessons = Number(row.total_lessons) || 0;
    const completedLessons = Number(row.completed_lessons) || 0;
    return {
      ...row,
      total_lessons: totalLessons,
      completed_lessons: completedLessons,
      submitted_count: Number(row.submitted_count) || 0,
      progress_percent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
    };
  });
}

/**
 * Đăng ký khóa học cho sinh viên
 */
async function enrollStudent({ studentId, courseId }) {
  const [existingRows] = await pool.execute(
    `SELECT id, status FROM enrollments WHERE student_id = ? AND course_id = ? LIMIT 1`,
    [studentId, courseId]
  );

  if (existingRows.length > 0) {
    if (existingRows[0].status === 'DROPPED') {
      await pool.execute(
        `UPDATE enrollments SET status = 'ACTIVE', enrolled_at = NOW() WHERE id = ?`,
        [existingRows[0].id]
      );
      return { id: existingRows[0].id, alreadyEnrolled: false };
    }
    return { id: existingRows[0].id, alreadyEnrolled: true };
  }

  const [result] = await pool.execute(
    `INSERT INTO enrollments (student_id, course_id, enrolled_at, status)
     VALUES (?, ?, NOW(), 'ACTIVE')`,
    [studentId, courseId]
  );
  return { id: result.insertId, alreadyEnrolled: false };
}

/**
 * Hủy đăng ký khóa học của sinh viên
 */
async function unenrollStudent({ studentId, courseId }) {
  const [result] = await pool.execute(
    `DELETE FROM enrollments WHERE student_id = ? AND course_id = ?`,
    [studentId, courseId]
  );
  return result.affectedRows > 0;
}

/**
 * Tìm module kèm instructor_id để kiểm tra quyền sở hữu
 */
async function findModuleWithOwner(moduleId) {
  const [rows] = await pool.execute(
    `SELECT m.id, m.course_id, m.title, m.order_index, c.instructor_id
     FROM modules m
     JOIN courses c ON m.course_id = c.id
     WHERE m.id = ? LIMIT 1`,
    [moduleId]
  );
  return rows[0] || null;
}

async function createModule({ courseId, title, orderIndex }) {
  const [result] = await pool.execute(
    `INSERT INTO modules (course_id, title, order_index) VALUES (?, ?, ?)`,
    [courseId, title, orderIndex || 1]
  );
  return result.insertId;
}

async function updateModule({ moduleId, title, orderIndex }) {
  const [result] = await pool.execute(
    `UPDATE modules SET title = ?, order_index = ? WHERE id = ?`,
    [title, orderIndex || 1, moduleId]
  );
  return result.affectedRows > 0;
}

async function deleteModule(moduleId) {
  const [result] = await pool.execute(
    `DELETE FROM modules WHERE id = ?`,
    [moduleId]
  );
  return result.affectedRows > 0;
}

/**
 * Tìm lesson kèm instructor_id để kiểm tra quyền sở hữu
 */
async function findLessonWithOwner(lessonId) {
  const [rows] = await pool.execute(
    `SELECT l.id, l.module_id, l.title, l.content, l.video_url, l.order_index,
            m.course_id, c.instructor_id
     FROM lessons l
     JOIN modules m ON l.module_id = m.id
     JOIN courses c ON m.course_id = c.id
     WHERE l.id = ? LIMIT 1`,
    [lessonId]
  );
  return rows[0] || null;
}

async function createLesson({ moduleId, title, content, videoUrl, orderIndex }) {
  const [result] = await pool.execute(
    `INSERT INTO lessons (module_id, title, content, video_url, order_index)
     VALUES (?, ?, ?, ?, ?)`,
    [moduleId, title, content || '', videoUrl || null, orderIndex || 1]
  );
  return result.insertId;
}

async function updateLesson({ lessonId, moduleId, title, content, videoUrl, orderIndex }) {
  const [result] = await pool.execute(
    `UPDATE lessons
     SET module_id = ?, title = ?, content = ?, video_url = ?, order_index = ?
     WHERE id = ?`,
    [moduleId, title, content || '', videoUrl || null, orderIndex || 1, lessonId]
  );
  return result.affectedRows > 0;
}

async function deleteLesson(lessonId) {
  const [result] = await pool.execute(
    `DELETE FROM lessons WHERE id = ?`,
    [lessonId]
  );
  return result.affectedRows > 0;
}

/**
 * Tìm assignment kèm instructor_id để kiểm tra quyền sở hữu
 */
async function findAssignmentWithOwner(assignmentId) {
  const [rows] = await pool.execute(
    `SELECT a.id, a.lesson_id, a.title, a.description, a.due_date, a.is_active, a.max_score,
            m.course_id, c.instructor_id
     FROM assignments a
     JOIN lessons l ON a.lesson_id = l.id
     JOIN modules m ON l.module_id = m.id
     JOIN courses c ON m.course_id = c.id
     WHERE a.id = ? LIMIT 1`,
    [assignmentId]
  );
  return rows[0] || null;
}

async function createAssignment({ lessonId, title, description, dueDate, maxScore }) {
  const [result] = await pool.execute(
    `INSERT INTO assignments (lesson_id, title, description, due_date, is_active, max_score)
     VALUES (?, ?, ?, ?, 1, ?)`,
    [lessonId, title, description || '', dueDate, maxScore || 10.0]
  );
  return result.insertId;
}

async function updateAssignment({ assignmentId, lessonId, title, description, dueDate, maxScore, isActive }) {
  const [result] = await pool.execute(
    `UPDATE assignments
     SET lesson_id = ?, title = ?, description = ?, due_date = ?, max_score = ?, is_active = ?
     WHERE id = ?`,
    [lessonId, title, description || '', dueDate, maxScore || 10.0, isActive ? 1 : 0, assignmentId]
  );
  return result.affectedRows > 0;
}

async function deleteAssignment(assignmentId) {
  const [result] = await pool.execute(
    `DELETE FROM assignments WHERE id = ?`,
    [assignmentId]
  );
  return result.affectedRows > 0;
}

/**
 * Lấy danh sách các bài nộp của sinh viên cho các khóa học của giảng viên
 */
async function getSubmissionsForInstructor(instructorId) {
  const [rows] = await pool.execute(
    `SELECT s.id, s.assignment_id, s.student_id, s.selected_answer, s.file_name, s.file_url,
            s.submitted_at, s.submit_status, s.score, s.feedback, s.graded_at,
            u.full_name AS student_name, u.email AS student_email,
            a.title AS assignment_title, a.max_score,
            c.id AS course_id, c.title AS course_title
     FROM submissions s
     JOIN assignments a ON s.assignment_id = a.id
     JOIN lessons l ON a.lesson_id = l.id
     JOIN modules m ON l.module_id = m.id
     JOIN courses c ON m.course_id = c.id
     JOIN users u ON s.student_id = u.id
     WHERE c.instructor_id = ?
     ORDER BY s.submitted_at DESC, s.id DESC`,
    [instructorId]
  );
  return rows;
}

/**
 * Tìm submission kèm instructor_id & max_score để kiểm tra quyền chấm điểm
 */
async function findSubmissionWithOwner(submissionId) {
  const [rows] = await pool.execute(
    `SELECT s.id, a.max_score, c.instructor_id
     FROM submissions s
     JOIN assignments a ON s.assignment_id = a.id
     JOIN lessons l ON a.lesson_id = l.id
     JOIN modules m ON l.module_id = m.id
     JOIN courses c ON m.course_id = c.id
     WHERE s.id = ? LIMIT 1`,
    [submissionId]
  );
  return rows[0] || null;
}

/**
 * Chấm điểm và gửi nhận xét cho bài nộp của sinh viên
 */
async function gradeSubmission({ submissionId, score, feedback }) {
  const [result] = await pool.execute(
    `UPDATE submissions
     SET score = ?, feedback = ?, graded_at = NOW()
     WHERE id = ?`,
    [score, feedback || null, submissionId]
  );
  return result.affectedRows > 0;
}

/**
 * Lấy dữ liệu chứng chỉ hoàn thành khóa học của sinh viên
 */
async function getCertificateData({ courseId, studentId }) {
  const [rows] = await pool.execute(
    `SELECT c.id AS course_id, c.title AS course_title,
            ins.full_name AS instructor_name,
            stu.id AS student_id, stu.full_name AS student_name, stu.email AS student_email,
            e.enrolled_at, e.status AS enrollment_status,
            (SELECT COUNT(*) FROM lessons l
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = c.id) AS total_lessons,
            (SELECT COUNT(*) FROM lesson_progress lp
             JOIN lessons l ON lp.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = c.id AND lp.student_id = stu.id AND lp.is_completed = 1) AS completed_lessons,
            (SELECT MAX(lp.completed_at) FROM lesson_progress lp
             JOIN lessons l ON lp.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE m.course_id = c.id AND lp.student_id = stu.id AND lp.is_completed = 1) AS completed_at
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     JOIN users ins ON c.instructor_id = ins.id
     JOIN users stu ON e.student_id = stu.id
     WHERE e.course_id = ? AND e.student_id = ? AND e.status != 'DROPPED'
     LIMIT 1`,
    [courseId, studentId]
  );

  return rows[0] || null;
}

module.exports = {
  getAllCourses,
  getCoursesByInstructor,
  getEnrolledCoursesByStudent,
  findCourseById,
  findCourseDetailById,
  createCourse,
  updateCourse,
  deleteCourse,
  getEnrolledStudentsByCourse,
  enrollStudent,
  unenrollStudent,
  findModuleWithOwner,
  createModule,
  updateModule,
  deleteModule,
  findLessonWithOwner,
  createLesson,
  updateLesson,
  deleteLesson,
  findAssignmentWithOwner,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  getSubmissionsForInstructor,
  findSubmissionWithOwner,
  gradeSubmission,
  getCertificateData
};
