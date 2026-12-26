const assignmentsService = require('./assignments.service');
const { isValidSubmissionFile, isAssignmentPastDue, isPositiveInt } = require('../../utils/validators');

async function getAssignmentDetail(req, res, next) {
  try {
    const { id } = req.params;
    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài tập không hợp lệ'
      });
    }

    const assignment = await assignmentsService.findAssignmentById(Number(id));
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài tập'
      });
    }

    return res.status(200).json({
      success: true,
      data: assignment,
      message: 'Lấy thông tin bài tập thành công'
    });
  } catch (error) {
    return next(error);
  }
}

async function submitAssignment(req, res, next) {
  try {
    const { id } = req.params;
    const { selectedAnswer, fileName, fileUrl } = req.body;
    const studentId = req.user.id;

    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài tập không hợp lệ'
      });
    }

    const assignment = await assignmentsService.findAssignmentById(Number(id));
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài tập'
      });
    }

    if (!assignment.is_active) {
      return res.status(400).json({
        success: false,
        message: 'Bài tập này hiện đã đóng nhận bài'
      });
    }

    // Kiểm tra sinh viên đã đăng ký khóa học chứa bài tập chưa
    const enrollment = await assignmentsService.checkStudentEnrollment(studentId, assignment.course_id);
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'Bạn cần đăng ký khóa học trước khi nộp bài tập'
      });
    }

    const cleanAnswer = selectedAnswer ? String(selectedAnswer).trim() : '';
    const cleanFileName = fileName ? String(fileName).trim() : '';

    if (!cleanAnswer && !cleanFileName) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng đính kèm file bài làm hoặc nhập nội dung câu trả lời'
      });
    }

    if (cleanFileName && !isValidSubmissionFile(cleanFileName)) {
      return res.status(400).json({
        success: false,
        message: 'Định dạng file không hợp lệ. Chỉ chấp nhận .zip, .rar, .pdf, .docx, .txt'
      });
    }

    const isLate = isAssignmentPastDue(assignment.due_date);
    const submitStatus = isLate ? 'LATE' : 'ON_TIME';

    const existing = await assignmentsService.findExistingSubmission(Number(id), studentId);
    let submissionId;
    let isUpdated = false;

    if (existing) {
      if (existing.score !== null) {
        return res.status(400).json({
          success: false,
          message: 'Bài nộp đã được giảng viên chấm điểm nên không thể nộp lại'
        });
      }
      submissionId = await assignmentsService.updateSubmission({
        submissionId: existing.id,
        selectedAnswer: cleanAnswer || null,
        fileName: cleanFileName || null,
        fileUrl: fileUrl || (cleanFileName ? `/uploads/submissions/${cleanFileName}` : null),
        submittedAt: new Date(),
        submitStatus
      });
      isUpdated = true;
    } else {
      submissionId = await assignmentsService.createSubmission({
        assignmentId: Number(id),
        studentId,
        selectedAnswer: cleanAnswer || null,
        fileName: cleanFileName || null,
        fileUrl: fileUrl || (cleanFileName ? `/uploads/submissions/${cleanFileName}` : null),
        submittedAt: new Date(),
        submitStatus
      });
    }

    const saved = await assignmentsService.findSubmissionById(submissionId);

    return res.status(isUpdated ? 200 : 201).json({
      success: true,
      message: isUpdated
        ? (isLate ? 'Cập nhật bài nộp thành công (Nộp muộn)' : 'Cập nhật bài nộp thành công')
        : (isLate ? 'Nộp bài thành công (Nộp muộn)' : 'Nộp bài thành công đúng hạn'),
      data: {
        submissionId,
        submitStatus,
        submission: saved
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAssignmentDetail,
  submitAssignment
};
