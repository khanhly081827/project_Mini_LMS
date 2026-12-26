const pool = require('../../config/db');

async function findAssignmentById(assignmentId) {
  const [rows] = await pool.execute(
    `SELECT a.id, a.lesson_id, a.title, a.description, a.due_date, a.is_active, a.max_score,
            m.course_id
     FROM assignments a
     JOIN lessons l ON a.lesson_id = l.id
     JOIN modules m ON l.module_id = m.id
     WHERE a.id = ? LIMIT 1`,
    [assignmentId]
  );
  return rows[0] || null;
}

async function checkStudentEnrollment(studentId, courseId) {
  const [rows] = await pool.execute(
    `SELECT id FROM enrollments
     WHERE student_id = ? AND course_id = ? AND status != 'DROPPED'
     LIMIT 1`,
    [studentId, courseId]
  );
  return rows[0] || null;
}

async function findExistingSubmission(assignmentId, studentId) {
  const [rows] = await pool.execute(
    `SELECT id, score, graded_at FROM submissions
     WHERE assignment_id = ? AND student_id = ?
     ORDER BY submitted_at DESC, id DESC
     LIMIT 1`,
    [assignmentId, studentId]
  );
  return rows[0] || null;
}

async function createSubmission({ assignmentId, studentId, selectedAnswer, fileName, fileUrl, submittedAt, submitStatus }) {
  const [result] = await pool.execute(
    `INSERT INTO submissions (assignment_id, student_id, selected_answer, file_name, file_url, submitted_at, submit_status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [assignmentId, studentId, selectedAnswer || null, fileName || null, fileUrl || null, submittedAt || new Date(), submitStatus || 'ON_TIME']
  );
  return result.insertId;
}

async function updateSubmission({ submissionId, selectedAnswer, fileName, fileUrl, submittedAt, submitStatus }) {
  await pool.execute(
    `UPDATE submissions
     SET selected_answer = ?, file_name = ?, file_url = ?, submitted_at = ?, submit_status = ?
     WHERE id = ?`,
    [selectedAnswer || null, fileName || null, fileUrl || null, submittedAt || new Date(), submitStatus || 'ON_TIME', submissionId]
  );
  return submissionId;
}

async function findSubmissionById(submissionId) {
  const [rows] = await pool.execute(
    `SELECT id, assignment_id, student_id, selected_answer, file_name, file_url,
            submitted_at, submit_status, score, feedback, graded_at
     FROM submissions WHERE id = ? LIMIT 1`,
    [submissionId]
  );
  return rows[0] || null;
}

module.exports = {
  findAssignmentById,
  checkStudentEnrollment,
  findExistingSubmission,
  createSubmission,
  updateSubmission,
  findSubmissionById
};
