import axiosClient from '../../api/axiosClient';

export const coursesApi = {
  // Lấy toàn bộ khóa học công khai (có hỗ trợ tìm kiếm)
  getAllCourses: async (search = '') => {
    const params = search && search.trim() ? { search: search.trim() } : undefined;
    return await axiosClient.get('/courses', { params });
  },

  // Lấy danh sách khóa học do giảng viên hiện tại phụ trách
  getInstructorCourses: async () => {
    return await axiosClient.get('/courses/instructor/my-courses');
  },

  // Lấy danh sách khóa học sinh viên hiện tại đã đăng ký
  getStudentCourses: async () => {
    return await axiosClient.get('/courses/student/my-courses');
  },

  // Lấy chi tiết khóa học kèm danh sách chương, bài học và bài tập
  getCourseDetail: async (courseId) => {
    return await axiosClient.get(`/courses/${courseId}`);
  },

  // Tạo khóa học mới (Giảng viên)
  createCourse: async (data) => {
    return await axiosClient.post('/courses', data);
  },

  // Cập nhật thông tin khóa học (Giảng viên)
  updateCourse: async (courseId, data) => {
    return await axiosClient.put(`/courses/${courseId}`, data);
  },

  // Xóa khóa học (Giảng viên)
  deleteCourse: async (courseId) => {
    return await axiosClient.delete(`/courses/${courseId}`);
  },

  // Xem danh sách sinh viên đã đăng ký khóa học (Giảng viên)
  getCourseStudents: async (courseId) => {
    return await axiosClient.get(`/courses/${courseId}/students`);
  },

  // Sinh viên đăng ký khóa học
  enrollCourse: async (courseId) => {
    return await axiosClient.post(`/courses/${courseId}/enroll`);
  },

  // Sinh viên hủy đăng ký khóa học
  unenrollCourse: async (courseId) => {
    return await axiosClient.delete(`/courses/${courseId}/enroll`);
  },

  // Lấy dữ liệu chứng chỉ hoàn thành khóa học (Sinh viên đạt 100%)
  getCertificate: async (courseId) => {
    return await axiosClient.get(`/courses/${courseId}/certificate`);
  },

  // CRUD Chương mục (Giảng viên)
  addModule: async (courseId, data) => {
    return await axiosClient.post(`/courses/${courseId}/modules`, data);
  },
  updateModule: async (moduleId, data) => {
    return await axiosClient.put(`/courses/modules/${moduleId}`, data);
  },
  deleteModule: async (moduleId) => {
    return await axiosClient.delete(`/courses/modules/${moduleId}`);
  },

  // CRUD Bài giảng (Giảng viên)
  addLesson: async (data) => {
    return await axiosClient.post('/courses/lessons', data);
  },
  updateLesson: async (lessonId, data) => {
    return await axiosClient.put(`/courses/lessons/${lessonId}`, data);
  },
  deleteLesson: async (lessonId) => {
    return await axiosClient.delete(`/courses/lessons/${lessonId}`);
  },

  // CRUD Bài tập (Giảng viên)
  addAssignment: async (data) => {
    return await axiosClient.post('/courses/assignments', data);
  },
  updateAssignment: async (assignmentId, data) => {
    return await axiosClient.put(`/courses/assignments/${assignmentId}`, data);
  },
  deleteAssignment: async (assignmentId) => {
    return await axiosClient.delete(`/courses/assignments/${assignmentId}`);
  },

  // Lấy danh sách bài nộp cần chấm của sinh viên (Giảng viên)
  getInstructorSubmissions: async () => {
    return await axiosClient.get('/courses/instructor/submissions');
  },

  // Chấm điểm bài nộp (Giảng viên)
  gradeSubmission: async (submissionId, data) => {
    return await axiosClient.put(`/courses/submissions/${submissionId}/grade`, data);
  }
};

export default coursesApi;
