import axiosClient from '../../api/axiosClient';

export const lessonsApi = {
  getLessonsByCourse: async (courseId) => {
    return await axiosClient.get(`/lessons?courseId=${courseId}`);
  },

  updateLessonProgress: async (lessonId, isCompleted) => {
    return await axiosClient.post(`/lessons/${lessonId}/progress`, { isCompleted });
  }
};

export default lessonsApi;
