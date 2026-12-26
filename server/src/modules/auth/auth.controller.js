const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authService = require('./auth.service');
const { isValidEmail, isValidRole } = require('../../utils/validators');

function signUserToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('Máy chủ chưa cấu hình JWT_SECRET');
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    avatar_url: user.avatar_url,
    created_at: user.created_at
  };
}

/**
 * Đăng ký tài khoản mới (FR01)
 * Endpoint: POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const { fullName, email, password, confirmPassword, role } = req.body;

    if (!fullName || !fullName.trim() || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ Họ tên, Email và Mật khẩu'
      });
    }

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Họ tên phải có ít nhất 2 ký tự'
      });
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!isValidEmail(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Định dạng email không hợp lệ'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có ít nhất 6 ký tự'
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu xác nhận không khớp'
      });
    }

    const normalizedRole = role ? String(role).toUpperCase() : 'STUDENT';
    if (!isValidRole(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Vai trò không hợp lệ (chỉ chấp nhận STUDENT hoặc INSTRUCTOR)'
      });
    }

    const existingUser = await authService.findUserByEmail(trimmedEmail);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email này đã được đăng ký. Vui lòng sử dụng email khác.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const defaultAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(trimmedName)}`;

    const userId = await authService.createUser({
      fullName: trimmedName,
      email: trimmedEmail,
      passwordHash,
      role: normalizedRole,
      avatarUrl: defaultAvatar
    });

    const newUser = await authService.findUserById(userId);
    const token = signUserToken(newUser);

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công',
      data: {
        token,
        user: sanitizeUser(newUser)
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Đăng nhập hệ thống (FR01)
 * Endpoint: POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ email và mật khẩu'
      });
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!isValidEmail(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Định dạng email không hợp lệ'
      });
    }

    const user = await authService.findUserByEmail(trimmedEmail);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác'
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác'
      });
    }

    const token = signUserToken(user);

    return res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công',
      data: {
        token,
        user: sanitizeUser(user)
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lấy thông tin người dùng hiện tại dựa trên Token (FR01)
 * Endpoint: GET /api/auth/me
 */
async function getMe(req, res, next) {
  try {
    const user = await authService.findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin người dùng'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Lấy thông tin người dùng thành công',
      data: { user: sanitizeUser(user) }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Cập nhật hồ sơ cá nhân (Họ tên, ảnh đại diện)
 * Endpoint: PUT /api/auth/profile
 */
async function updateProfile(req, res, next) {
  try {
    const { fullName, avatarUrl } = req.body;

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập họ tên'
      });
    }

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Họ tên phải có ít nhất 2 ký tự'
      });
    }

    const currentUser = await authService.findUserById(req.user.id);
    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản người dùng'
      });
    }

    const nextAvatar = avatarUrl !== undefined
      ? (avatarUrl && avatarUrl.trim() ? avatarUrl.trim() : null)
      : currentUser.avatar_url;

    await authService.updateUserProfile({
      id: req.user.id,
      fullName: trimmedName,
      avatarUrl: nextAvatar
    });

    const updatedUser = await authService.findUserById(req.user.id);
    const token = signUserToken(updatedUser);

    return res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ cá nhân thành công',
      data: {
        token,
        user: sanitizeUser(updatedUser)
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Đổi mật khẩu tài khoản hiện tại
 * Endpoint: PUT /api/auth/change-password
 */
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có ít nhất 6 ký tự'
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu xác nhận không khớp'
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải khác mật khẩu hiện tại'
      });
    }

    const user = await authService.findUserWithPasswordById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản người dùng'
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu hiện tại không chính xác'
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await authService.updateUserPassword({
      id: req.user.id,
      passwordHash
    });

    return res.status(200).json({
      success: true,
      message: 'Đổi mật khẩu thành công',
      data: null
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword
};
