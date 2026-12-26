import axiosClient from '../../api/axiosClient';

/**
 * Các hàm gọi API liên quan đến Xác thực, Đăng ký & Hồ sơ cá nhân (FR01)
 */
export const authApi = {
  register: async (payload) => {
    return await axiosClient.post('/auth/register', payload);
  },

  login: async (credentials) => {
    return await axiosClient.post('/auth/login', credentials);
  },

  getMe: async () => {
    return await axiosClient.get('/auth/me');
  },

  updateProfile: async (payload) => {
    return await axiosClient.put('/auth/profile', payload);
  },

  changePassword: async (payload) => {
    return await axiosClient.put('/auth/change-password', payload);
  }
};

export default authApi;
