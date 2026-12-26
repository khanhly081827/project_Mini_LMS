/**
 * Kiểm tra định dạng Email hợp lệ
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof email === 'string' && emailRegex.test(email.trim());
}

/**
 * Kiểm tra vai trò hợp lệ
 */
function isValidRole(role) {
  return role === 'INSTRUCTOR' || role === 'STUDENT';
}

/**
 * Kiểm tra trạng thái khóa học hợp lệ
 */
function isValidCourseStatus(status) {
  return status === 'DRAFT' || status === 'PUBLISHED';
}

/**
 * Kiểm tra số nguyên dương hợp lệ
 */
function isPositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0;
}

/**
 * Kiểm tra phần mở rộng file nộp bài hợp lệ (.zip, .rar, .pdf, .docx, .txt)
 */
function isValidSubmissionFile(fileName) {
  if (!fileName || typeof fileName !== 'string') return false;
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot === -1) return false;
  const allowedExtensions = ['.zip', '.rar', '.pdf', '.docx', '.txt'];
  const ext = fileName.slice(lastDot).toLowerCase();
  return allowedExtensions.includes(ext);
}

/**
 * Kiểm tra hạn nộp bài tập (due_date) so với thời điểm hiện tại
 */
function isAssignmentPastDue(dueDate) {
  if (!dueDate) return false;
  const now = new Date();
  const due = new Date(dueDate);
  if (isNaN(due.getTime())) return false;
  return now > due;
}

/**
 * Chuyển đổi giá trị ngày giờ HTML datetime-local / ISO sang định dạng MySQL DATETIME
 */
function toMySQLDateTime(dateInput) {
  if (!dateInput) return null;
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

module.exports = {
  isValidEmail,
  isValidRole,
  isValidCourseStatus,
  isPositiveInt,
  isValidSubmissionFile,
  isAssignmentPastDue,
  toMySQLDateTime
};
