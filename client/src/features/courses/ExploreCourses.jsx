import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import coursesApi from './coursesApi';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60';

export default function ExploreCourses() {
  const navigate = useNavigate();
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'AVAILABLE' | 'ENROLLED'
  const [busyCourseId, setBusyCourseId] = useState(null);
  const [unenrollTarget, setUnenrollTarget] = useState(null);

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await coursesApi.getAllCourses();
      if (res.success && Array.isArray(res.data)) {
        setCourses(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể tải danh sách khóa học');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleEnroll = async (course) => {
    try {
      setBusyCourseId(course.id);
      const res = await coursesApi.enrollCourse(course.id);
      if (res.success) {
        toast.success(res.message || `Đã đăng ký khóa học "${course.title}"!`);
        setCourses((prev) =>
          prev.map((c) =>
            c.id === course.id
              ? { ...c, is_enrolled: true, student_count: c.is_enrolled ? c.student_count : c.student_count + 1 }
              : c
          )
        );
      }
    } catch (err) {
      toast.error(err.message || 'Đăng ký khóa học thất bại');
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleConfirmUnenroll = async () => {
    if (!unenrollTarget) return;
    try {
      setBusyCourseId(unenrollTarget.id);
      const res = await coursesApi.unenrollCourse(unenrollTarget.id);
      if (res.success) {
        toast.success(`Đã hủy đăng ký khóa học "${unenrollTarget.title}"`);
        setCourses((prev) =>
          prev.map((c) =>
            c.id === unenrollTarget.id
              ? { ...c, is_enrolled: false, student_count: Math.max(0, c.student_count - 1) }
              : c
          )
        );
        setUnenrollTarget(null);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể hủy đăng ký khóa học');
    } finally {
      setBusyCourseId(null);
    }
  };

  // Tìm kiếm & lọc chạy tức thì khi gõ từ khóa
  const filteredCourses = courses.filter((course) => {
    if (filterMode === 'AVAILABLE' && course.is_enrolled) return false;
    if (filterMode === 'ENROLLED' && !course.is_enrolled) return false;

    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (course.title || '').toLowerCase().includes(q) ||
      (course.description || '').toLowerCase().includes(q) ||
      (course.instructor_name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ padding: '32px 24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
            Khám phá Khóa học
          </h1>
          <StatusBadge type="STUDENT" label="Sinh viên" />
        </div>
        <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>
          Tìm kiếm, xem chi tiết và đăng ký các khóa học công khai do giảng viên xuất bản.
        </p>
      </div>

      {/* Tìm kiếm & Lọc */}
      <div style={{ marginBottom: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '260px', maxWidth: '460px' }}>
          <input
            type="text"
            placeholder="🔍 Tìm kiếm theo tên khóa học, mô tả hoặc giảng viên..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '11px 36px 11px 14px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '14px',
              backgroundColor: '#ffffff'
            }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Xóa từ khóa tìm kiếm"
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              ×
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { key: 'ALL', label: `Tất cả (${courses.length})` },
            { key: 'AVAILABLE', label: `Chưa đăng ký (${courses.filter((c) => !c.is_enrolled).length})` },
            { key: 'ENROLLED', label: `Đã đăng ký (${courses.filter((c) => c.is_enrolled).length})` }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key)}
              style={{
                padding: '9px 14px',
                borderRadius: '8px',
                border: filterMode === tab.key ? '1px solid #2563eb' : '1px solid #cbd5e1',
                backgroundColor: filterMode === tab.key ? '#eff6ff' : '#ffffff',
                color: filterMode === tab.key ? '#2563eb' : '#475569',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Khóa học */}
      {loading ? (
        <div style={{ padding: '60px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div className="spinner"></div>
          <span style={{ color: '#64748b', fontSize: '14px' }}>Đang tải danh sách khóa học...</span>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div style={{
          padding: '56px 24px',
          textAlign: 'center',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px dashed #cbd5e1'
        }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔎</div>
          <h3 style={{ fontSize: '16.5px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Không tìm thấy khóa học phù hợp
          </h3>
          <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0 }}>
            Thử nhập từ khóa khác hoặc chuyển bộ lọc sang “Tất cả”.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '22px' }}>
          {filteredCourses.map((course) => {
            const isBusy = busyCourseId === course.id;
            return (
              <div
                key={course.id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.03)'
                }}
              >
                <div style={{ position: 'relative', height: '175px', overflow: 'hidden', backgroundColor: '#e2e8f0' }}>
                  <img
                    src={course.thumbnail_url || DEFAULT_THUMB}
                    alt={course.title}
                    onError={(e) => { e.currentTarget.src = DEFAULT_THUMB; }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                    onClick={() => navigate(`/student/courses/${course.id}`)}
                  />
                  {course.is_enrolled && (
                    <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                      <StatusBadge type="ACTIVE" label="Đã đăng ký" />
                    </div>
                  )}
                </div>

                <div style={{ padding: '18px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: '600', color: '#475569' }}>
                      👨‍🏫 {course.instructor_name}
                    </span>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                      👥 {course.student_count} học viên
                    </span>
                  </div>

                  <h3
                    onClick={() => navigate(`/student/courses/${course.id}`)}
                    style={{ fontSize: '16.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px 0', lineHeight: 1.35, cursor: 'pointer' }}
                  >
                    {course.title}
                  </h3>

                  <p style={{ fontSize: '13.5px', color: '#64748b', margin: '0 0 14px 0', lineHeight: 1.45, flex: 1 }}>
                    {course.description || 'Chưa có mô tả chi tiết cho khóa học này.'}
                  </p>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12.5px',
                    color: '#475569',
                    marginBottom: '16px',
                    backgroundColor: '#f8fafc',
                    padding: '9px 12px',
                    borderRadius: '8px'
                  }}>
                    <span>📚 {course.module_count} chương</span>
                    <span>🎥 {course.lesson_count} bài giảng</span>
                    <span>📝 {course.assignment_count} bài tập</span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => navigate(`/student/courses/${course.id}`)}
                      style={{
                        flex: 1,
                        backgroundColor: '#f8fafc',
                        color: '#334155',
                        border: '1px solid #cbd5e1',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      Xem chi tiết
                    </button>

                    {course.is_enrolled ? (
                      <>
                        <button
                          type="button"
                          onClick={() => navigate(`/student/courses/${course.id}`)}
                          style={{
                            flex: 1.2,
                            backgroundColor: '#059669',
                            color: '#ffffff',
                            border: 'none',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          Vào học ngay →
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setUnenrollTarget(course)}
                          style={{
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            padding: '9px 10px',
                            borderRadius: '8px',
                            fontSize: '12.5px',
                            fontWeight: '600',
                            cursor: isBusy ? 'not-allowed' : 'pointer'
                          }}
                          title="Hủy đăng ký khóa học"
                        >
                          Hủy
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleEnroll(course)}
                        style={{
                          flex: 1.2,
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: '600',
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                          opacity: isBusy ? 0.7 : 1
                        }}
                      >
                        {isBusy ? 'Đang đăng ký...' : 'Đăng ký học'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={!!unenrollTarget}
        title="Hủy đăng ký khóa học"
        message={
          unenrollTarget
            ? `Bạn có chắc chắn muốn hủy đăng ký khóa học "${unenrollTarget.title}"? Khóa học sẽ được gỡ khỏi mục Khóa học của tôi.`
            : ''
        }
        confirmText="Hủy đăng ký"
        danger
        loading={busyCourseId === unenrollTarget?.id}
        onConfirm={handleConfirmUnenroll}
        onCancel={() => setUnenrollTarget(null)}
      />
    </div>
  );
}
