import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import coursesApi from './coursesApi';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import CertificateModal from '../../components/CertificateModal';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60';

export default function StudentCourses() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unenrollTarget, setUnenrollTarget] = useState(null);
  const [unenrolling, setUnenrolling] = useState(false);
  const [certificate, setCertificate] = useState(null);
  const [loadingCertId, setLoadingCertId] = useState(null);

  const loadMyCourses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await coursesApi.getStudentCourses();
      if (res.success && Array.isArray(res.data)) {
        setCourses(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể tải danh sách khóa học của bạn');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyCourses();
  }, [loadMyCourses]);

  const handleConfirmUnenroll = async () => {
    if (!unenrollTarget) return;
    try {
      setUnenrolling(true);
      const res = await coursesApi.unenrollCourse(unenrollTarget.id);
      if (res.success) {
        toast.success(`Đã hủy đăng ký khóa học "${unenrollTarget.title}"`);
        setCourses((prev) => prev.filter((c) => c.id !== unenrollTarget.id));
        setUnenrollTarget(null);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể hủy đăng ký khóa học');
    } finally {
      setUnenrolling(false);
    }
  };

  const handleViewCertificate = async (e, courseId) => {
    e.stopPropagation();
    try {
      setLoadingCertId(courseId);
      const res = await coursesApi.getCertificate(courseId);
      if (res.success && res.data) {
        setCertificate(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể mở chứng chỉ');
    } finally {
      setLoadingCertId(null);
    }
  };

  return (
    <div style={{ padding: '32px 24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '26px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
              Khóa học của tôi
            </h1>
            <StatusBadge type="STUDENT" label="Sinh viên" />
          </div>
          <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>
            Chào mừng bạn <strong>{user?.full_name}</strong>. Tiếp tục học tập, theo dõi tiến độ và nhận chứng chỉ khi đạt 100%.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/explore')}
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(37,99,235,0.2)'
          }}
        >
          🔍 Khám phá khóa học mới
        </button>
      </div>

      {/* Danh sách Khóa học đã đăng ký */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
            Khóa học đang theo học ({courses.length})
          </h2>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            Bấm vào thẻ khóa học để vào xem bài giảng và làm bài tập
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '48px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div className="spinner"></div>
            <span style={{ color: '#64748b', fontSize: '14px' }}>Đang tải khóa học của bạn...</span>
          </div>
        ) : courses.length === 0 ? (
          <div style={{
            padding: '48px 24px',
            textAlign: 'center',
            backgroundColor: '#f8fafc',
            borderRadius: '10px',
            border: '1px dashed #cbd5e1'
          }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎒</div>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
              Bạn chưa đăng ký khóa học nào
            </h3>
            <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '16px' }}>
              Hãy vào mục Khám phá Khóa học để tìm và đăng ký khóa học phù hợp với bạn.
            </p>
            <button
              type="button"
              onClick={() => navigate('/student/explore')}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                padding: '9px 18px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Khám phá ngay →
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
            {courses.map((course) => {
              const isCompleted = course.total_lessons > 0 && course.progress_percent === 100;
              return (
                <div
                  key={course.id}
                  onClick={() => navigate(`/student/courses/${course.id}`)}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    backgroundColor: '#ffffff',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.03)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 8px 18px rgba(0,0,0,0.08)';
                    e.currentTarget.style.borderColor = '#93c5fd';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 5px rgba(0,0,0,0.03)';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/student/courses/${course.id}`); }}
                >
                  <div style={{ position: 'relative', height: '170px', overflow: 'hidden', backgroundColor: '#e2e8f0' }}>
                    <img
                      src={course.thumbnail_url || DEFAULT_THUMB}
                      alt={course.title}
                      onError={(e) => { e.currentTarget.src = DEFAULT_THUMB; }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                      <StatusBadge
                        type={isCompleted ? 'COMPLETED' : 'ACTIVE'}
                        label={isCompleted ? 'Hoàn thành 100%' : 'Đang học'}
                      />
                    </div>
                  </div>

                  <div style={{ padding: '18px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: '16.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 6px 0', lineHeight: 1.35 }}>
                      {course.title}
                    </h3>
                    <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 12px 0' }}>
                      Giảng viên: <strong>{course.instructor_name}</strong>
                    </p>

                    {/* Thanh tiến độ thật từ MySQL */}
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#475569', marginBottom: '5px' }}>
                        <span>Tiến độ: {course.completed_lessons}/{course.total_lessons} bài giảng</span>
                        <span style={{ fontWeight: '700', color: isCompleted ? '#059669' : '#2563eb' }}>
                          {course.progress_percent}%
                        </span>
                      </div>
                      <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${course.progress_percent}%`,
                          height: '100%',
                          backgroundColor: isCompleted ? '#059669' : '#2563eb',
                          borderRadius: '999px',
                          transition: 'width 0.3s ease'
                        }} />
                      </div>
                    </div>

                    <div style={{
                      fontSize: '12.5px',
                      color: '#475569',
                      backgroundColor: '#f8fafc',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      marginBottom: '14px'
                    }}>
                      📝 Bài tập đã nộp: <strong>{course.submitted_count}/{course.assignment_count}</strong>
                    </div>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      borderTop: '1px solid #f1f5f9',
                      paddingTop: '12px',
                      flexWrap: 'wrap',
                      marginTop: 'auto'
                    }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/student/courses/${course.id}`);
                        }}
                        style={{
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          padding: '7px 14px',
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        {isCompleted ? 'Xem lại bài học →' : 'Tiếp tục học →'}
                      </button>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        {isCompleted && (
                          <button
                            type="button"
                            disabled={loadingCertId === course.id}
                            onClick={(e) => handleViewCertificate(e, course.id)}
                            style={{
                              backgroundColor: '#fef3c7',
                              color: '#b45309',
                              border: '1px solid #fcd34d',
                              padding: '7px 11px',
                              borderRadius: '6px',
                              fontSize: '12.5px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {loadingCertId === course.id ? '...' : '🏆 Chứng chỉ'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setUnenrollTarget(course);
                          }}
                          style={{
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            padding: '7px 11px',
                            borderRadius: '6px',
                            fontSize: '12.5px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!unenrollTarget}
        title="Hủy đăng ký khóa học"
        message={
          unenrollTarget
            ? `Bạn có chắc chắn muốn hủy đăng ký khóa học "${unenrollTarget.title}"?`
            : ''
        }
        confirmText="Hủy đăng ký"
        danger
        loading={unenrolling}
        onConfirm={handleConfirmUnenroll}
        onCancel={() => setUnenrollTarget(null)}
      />

      <CertificateModal
        certificate={certificate}
        onClose={() => setCertificate(null)}
      />
    </div>
  );
}
