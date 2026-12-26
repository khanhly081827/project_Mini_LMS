import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import useAuth from './hooks/useAuth';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './features/auth/Login';
import Profile from './features/auth/Profile';
import InstructorCourses from './features/courses/InstructorCourses';
import CourseDetailManager from './features/courses/CourseDetailManager';
import InstructorGrading from './features/assignments/InstructorGrading';
import StudentCourses from './features/courses/StudentCourses';
import StudentCourseStudy from './features/lessons/StudentCourseStudy';
import ExploreCourses from './features/courses/ExploreCourses';
import './App.css';

// Component điều hướng trang chủ dựa trên trạng thái đăng nhập và vai trò
function HomeRedirect() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return user?.role === 'INSTRUCTOR' ? (
    <Navigate to="/instructor/courses" replace />
  ) : (
    <Navigate to="/student/courses" replace />
  );
}

// Bố cục chính kèm thanh điều hướng Navbar
function MainLayout({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1 }}>{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Màn hình Đăng nhập & Đăng ký (UI01) */}
            <Route path="/login" element={<Login />} />

            {/* Điều hướng trang gốc */}
            <Route path="/" element={<HomeRedirect />} />

            {/* Hồ sơ cá nhân (dùng chung cho cả Giảng viên & Sinh viên) */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['INSTRUCTOR', 'STUDENT']}>
                  <MainLayout>
                    <Profile />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Khu vực Giảng viên (Protected - Role: INSTRUCTOR) */}
            <Route
              path="/instructor/*"
              element={
                <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                  <MainLayout>
                    <Routes>
                      {/* UI02: Quản lý danh sách khóa học */}
                      <Route path="courses" element={<InstructorCourses />} />
                      {/* UI03: Quản lý chi tiết chương mục, bài giảng, bài tập & sinh viên */}
                      <Route path="courses/:courseId" element={<CourseDetailManager />} />
                      {/* UI08: Quản lý chấm điểm & bài nộp */}
                      <Route path="grading" element={<InstructorGrading />} />
                      {/* Fallback Giảng viên */}
                      <Route path="*" element={<Navigate to="/instructor/courses" replace />} />
                    </Routes>
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Khu vực Sinh viên (Protected - Role: STUDENT) */}
            <Route
              path="/student/*"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <MainLayout>
                    <Routes>
                      {/* UI04: Khóa học đã đăng ký */}
                      <Route path="courses" element={<StudentCourses />} />
                      {/* UI05 & UI06: Xem chi tiết / học trực tuyến / nộp bài / chứng chỉ */}
                      <Route path="courses/:courseId" element={<StudentCourseStudy />} />
                      {/* UI04: Khám phá & tìm kiếm khóa học để đăng ký */}
                      <Route path="explore" element={<ExploreCourses />} />
                      {/* Fallback Sinh viên */}
                      <Route path="*" element={<Navigate to="/student/courses" replace />} />
                    </Routes>
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Bắt các đường dẫn không hợp lệ */}
            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
