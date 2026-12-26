import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import './Login.css';

export default function Login() {
  const [mode, setMode] = useState('LOGIN'); // 'LOGIN' | 'REGISTER'

  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register states
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState('STUDENT');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, register, isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const sessionExpired = searchParams.get('session_expired') === 'true';

  useEffect(() => {
    if (isAuthenticated && user) {
      const redirectPath = location.state?.from?.pathname || (user.role === 'INSTRUCTOR' ? '/instructor/courses' : '/student/courses');
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, user, navigate, location.state]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập địa chỉ email');
      return;
    }

    if (!password) {
      setErrorMsg('Vui lòng nhập mật khẩu');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await login(email.trim(), password);
      toast.success(`Chào mừng ${result.user.full_name} đã đăng nhập!`);
      if (result.user.role === 'INSTRUCTOR') {
        navigate('/instructor/courses', { replace: true });
      } else {
        navigate('/student/courses', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Vui lòng nhập họ và tên');
      return;
    }
    if (!regEmail.trim()) {
      setErrorMsg('Vui lòng nhập địa chỉ email');
      return;
    }
    if (!regPassword || regPassword.length < 6) {
      setErrorMsg('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await register({
        fullName: fullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        confirmPassword: regConfirmPassword,
        role: regRole
      });
      toast.success(`Đăng ký thành công! Chào mừng ${result.user.full_name}.`);
      if (result.user.role === 'INSTRUCTOR') {
        navigate('/instructor/courses', { replace: true });
      } else {
        navigate('/student/courses', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Đăng ký tài khoản thất bại. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (demoEmail) => {
    setMode('LOGIN');
    setEmail(demoEmail);
    setPassword('123456');
    setErrorMsg('');
  };

  return (
    <div className="login-container">
      <div className="login-card">
        {/* Header */}
        <div className="login-header">
          <div className="login-logo">🎓</div>
          <h1 className="login-title">Mini LMS</h1>
          <p className="login-subtitle">Hệ thống Quản lý Học tập Trực tuyến</p>
        </div>

        {/* Tab chuyển đổi Đăng nhập / Đăng ký */}
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'LOGIN'}
            className={`auth-tab-btn ${mode === 'LOGIN' ? 'active' : ''}`}
            onClick={() => switchMode('LOGIN')}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'REGISTER'}
            className={`auth-tab-btn ${mode === 'REGISTER' ? 'active' : ''}`}
            onClick={() => switchMode('REGISTER')}
          >
            Đăng ký tài khoản
          </button>
        </div>

        {/* Thông báo phiên hết hạn */}
        {sessionExpired && !errorMsg && mode === 'LOGIN' && (
          <div className="login-alert login-alert-info">
            <span>ℹ️</span>
            <span>Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.</span>
          </div>
        )}

        {/* Thông báo lỗi */}
        {errorMsg && (
          <div className="login-alert login-alert-error">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {mode === 'LOGIN' ? (
          <>
            <form className="login-form" onSubmit={handleLoginSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">Email</label>
                <div className="input-wrapper">
                  <input
                    id="login-email"
                    type="email"
                    className="form-input"
                    placeholder="nguyenvana@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="login-password">Mật khẩu</label>
                <div className="input-wrapper">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn-submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <div className="spinner-small"></div>
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  'Đăng nhập'
                )}
              </button>
            </form>

            {/* Khu vực tài khoản mẫu từ CSDL */}
            <div className="demo-section">
              <div className="demo-title">Điền nhanh tài khoản mẫu (mật khẩu: 123456)</div>
              <div className="demo-buttons-grid">
                <button
                  type="button"
                  className="btn-demo"
                  onClick={() => handleQuickFill('nguyenvana@gmail.com')}
                >
                  <strong>👨‍🏫 Giảng viên A</strong>
                  <span>nguyenvana@gmail.com</span>
                </button>

                <button
                  type="button"
                  className="btn-demo"
                  onClick={() => handleQuickFill('nguyenvanb@gmail.com')}
                >
                  <strong>👨‍🎓 Sinh viên B</strong>
                  <span>nguyenvanb@gmail.com</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <form className="login-form" onSubmit={handleRegisterSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-fullname">Họ và tên *</label>
              <input
                id="reg-fullname"
                type="text"
                className="form-input"
                placeholder="Ví dụ: Trần Thị C"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email *</label>
              <input
                id="reg-email"
                type="email"
                className="form-input"
                placeholder="example@gmail.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                autoComplete="email"
                disabled={isSubmitting}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Mật khẩu * (tối thiểu 6 ký tự)</label>
              <div className="input-wrapper">
                <input
                  id="reg-password"
                  type={showRegPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                >
                  {showRegPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm-password">Xác nhận mật khẩu *</label>
              <input
                id="reg-confirm-password"
                type={showRegPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Nhập lại mật khẩu"
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                autoComplete="new-password"
                disabled={isSubmitting}
              />
            </div>

            <div className="form-group">
              <span className="form-label">Vai trò tài khoản *</span>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-option ${regRole === 'STUDENT' ? 'selected' : ''}`}
                  onClick={() => setRegRole('STUDENT')}
                  disabled={isSubmitting}
                >
                  <span style={{ fontSize: '20px' }}>👨‍🎓</span>
                  <span>Sinh viên</span>
                </button>
                <button
                  type="button"
                  className={`role-option ${regRole === 'INSTRUCTOR' ? 'selected' : ''}`}
                  onClick={() => setRegRole('INSTRUCTOR')}
                  disabled={isSubmitting}
                >
                  <span style={{ fontSize: '20px' }}>👨‍🏫</span>
                  <span>Giảng viên</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <div className="spinner-small"></div>
                  <span>Đang tạo tài khoản...</span>
                </>
              ) : (
                'Đăng ký ngay'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
