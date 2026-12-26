import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import coursesApi from './coursesApi';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60';

export default function InstructorCourses() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal tạo / sửa khóa học
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formThumb, setFormThumb] = useState('');
  const [formStatus, setFormStatus] = useState('PUBLISHED');
  const [saving, setSaving] = useState(false);

  // Modal xác nhận xóa
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await coursesApi.getInstructorCourses();
      if (res.success && Array.isArray(res.data)) {
        setCourses(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể tải danh sách khóa học từ máy chủ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const openCreateModal = () => {
    setEditingCourse(null);
    setFormTitle('');
    setFormDesc('');
    setFormThumb('');
    setFormStatus('PUBLISHED');
    setCourseModalOpen(true);
  };

  const openEditModal = (e, course) => {
    e.stopPropagation();
    setEditingCourse(course);
    setFormTitle(course.title || '');
    setFormDesc(course.description || '');
    setFormThumb(course.thumbnail_url || '');
    setFormStatus(course.status || 'PUBLISHED');
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast.warning('Vui lòng nhập tên khóa học');
      return;
    }

    const payload = {
      title: formTitle.trim(),
      description: formDesc.trim(),
      thumbnailUrl: formThumb.trim(),
      status: formStatus
    };

    try {
      setSaving(true);
      if (editingCourse) {
        const res = await coursesApi.updateCourse(editingCourse.id, payload);
        if (res.success) {
          toast.success('Đã cập nhật khóa học thành công!');
          setCourseModalOpen(false);
          await loadCourses();
        }
      } else {
        const res = await coursesApi.createCourse(payload);
        if (res.success) {
          toast.success(
            formStatus === 'PUBLISHED'
              ? 'Tạo khóa học mới thành công! Sinh viên có thể thấy ngay.'
              : 'Đã lưu khóa học ở trạng thái bản nháp.'
          );
          setCourseModalOpen(false);
          await loadCourses();
        }
      }
    } catch (err) {
      toast.error(err.message || 'Không thể lưu khóa học');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await coursesApi.deleteCourse(deleteTarget.id);
      if (res.success) {
        toast.success(`Đã xóa khóa học "${deleteTarget.title}"`);
        setCourses((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        setDeleteTarget(null);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể xóa khóa học');
    } finally {
      setDeleting(false);
    }
  };

  const filteredCourses = courses.filter((c) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.title || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ padding: '32px 24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
              Quản lý Khóa học
            </h1>
            <StatusBadge type="INSTRUCTOR" label="Giảng viên" />
          </div>
          <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>
            Chào mừng Thầy/Cô <strong>{user?.full_name}</strong>. Tạo, chỉnh sửa khóa học và quản lý nội dung bài giảng.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 2px 4px rgba(37,99,235,0.2)'
          }}
        >
          <span>+</span> Tạo khóa học mới
        </button>
      </div>

      {/* Thanh tìm kiếm */}
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="🔍 Tìm nhanh trong danh sách khóa học của bạn..."
          style={{
            width: '100%',
            maxWidth: '420px',
            padding: '10px 14px',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            fontSize: '14px',
            backgroundColor: '#ffffff'
          }}
        />
      </div>

      {/* Danh sách Khóa học */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
            Khóa học đang phụ trách ({filteredCourses.length})
          </h2>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            Bấm vào thẻ khóa học để quản lý bài giảng, bài tập và xem danh sách sinh viên
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '48px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div className="spinner"></div>
            <span style={{ fontSize: '14px', color: '#64748b' }}>Đang tải danh sách khóa học...</span>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div style={{
            padding: '48px 24px',
            textAlign: 'center',
            backgroundColor: '#f8fafc',
            borderRadius: '10px',
            border: '1px dashed #cbd5e1'
          }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📚</div>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
              {courses.length === 0 ? 'Bạn chưa có khóa học nào' : 'Không tìm thấy khóa học phù hợp'}
            </h3>
            <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '16px' }}>
              {courses.length === 0
                ? 'Hãy nhấn nút "+ Tạo khóa học mới" để bắt đầu xây dựng bài giảng của bạn.'
                : 'Thử thay đổi từ khóa tìm kiếm khác.'}
            </p>
            {courses.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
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
                + Tạo khóa học đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '20px' }}>
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                onClick={() => navigate(`/instructor/courses/${course.id}`)}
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
                onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/instructor/courses/${course.id}`); }}
              >
                {/* Ảnh Thumbnail */}
                <div style={{ position: 'relative', height: '170px', overflow: 'hidden', backgroundColor: '#e2e8f0' }}>
                  <img
                    src={course.thumbnail_url || DEFAULT_THUMB}
                    alt={course.title}
                    onError={(e) => { e.currentTarget.src = DEFAULT_THUMB; }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                    <StatusBadge
                      type={course.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT'}
                      label={course.status === 'PUBLISHED' ? 'Công khai' : 'Bản nháp'}
                    />
                  </div>
                </div>

                {/* Thông tin Khóa học */}
                <div style={{ padding: '18px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: '16.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px 0', lineHeight: 1.35 }}>
                    {course.title}
                  </h3>
                  <p style={{ fontSize: '13.5px', color: '#64748b', margin: '0 0 14px 0', lineHeight: 1.45, flex: 1 }}>
                    {course.description || 'Chưa có mô tả cho khóa học này.'}
                  </p>

                  {/* Thống kê thật từ MySQL */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '6px',
                    padding: '9px 10px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#475569',
                    marginBottom: '14px',
                    textAlign: 'center'
                  }}>
                    <span title="Số chương">📚 {course.module_count}</span>
                    <span title="Số bài giảng">🎥 {course.lesson_count}</span>
                    <span title="Số bài tập">📝 {course.assignment_count}</span>
                    <span title="Số sinh viên đã đăng ký">👥 {course.student_count}</span>
                  </div>

                  {/* Nút hành động */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    borderTop: '1px solid #f1f5f9',
                    paddingTop: '12px'
                  }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/instructor/courses/${course.id}`);
                      }}
                      style={{
                        backgroundColor: '#eff6ff',
                        color: '#2563eb',
                        border: '1px solid #bfdbfe',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '12.5px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      Quản lý →
                    </button>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={(e) => openEditModal(e, course)}
                        style={{
                          backgroundColor: '#f8fafc',
                          color: '#334155',
                          border: '1px solid #cbd5e1',
                          padding: '6px 11px',
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(course);
                        }}
                        style={{
                          backgroundColor: '#fef2f2',
                          color: '#dc2626',
                          border: '1px solid #fecaca',
                          padding: '6px 11px',
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Tạo / Sửa Khóa học */}
      {courseModalOpen && (
        <div
          style={{
            position: 'fixed', inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
          }}
          onClick={() => setCourseModalOpen(false)}
        >
          <div
            style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '24px', width: '100%', maxWidth: '520px', boxShadow: '0 20px 35px rgba(15,23,42,0.2)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '18px', color: '#0f172a' }}>
              {editingCourse ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}
            </h3>
            <form onSubmit={handleSaveCourse} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>
                  Tên khóa học *
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Lập trình Full-Stack với React & Node.js"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }}
                  autoFocus
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>
                  Mô tả khóa học
                </label>
                <textarea
                  rows="3"
                  placeholder="Giới thiệu mục tiêu và nội dung khóa học..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>
                  Ảnh bìa khóa học (URL, để trống dùng ảnh mặc định)
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={formThumb}
                  onChange={(e) => setFormThumb(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>
                  Trạng thái hiển thị
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }}
                >
                  <option value="PUBLISHED">Công khai (Sinh viên thấy và đăng ký ngay)</option>
                  <option value="DRAFT">Bản nháp (Chỉ giảng viên thấy)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setCourseModalOpen(false)}
                  style={{ padding: '9px 16px', border: '1px solid #cbd5e1', borderRadius: '8px', backgroundColor: '#f8fafc', color: '#475569', fontWeight: '600', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '9px 18px', border: 'none', borderRadius: '8px', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? 'Đang lưu...' : (editingCourse ? 'Lưu thay đổi' : 'Tạo khóa học')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác nhận Xóa Khóa học */}
      <ConfirmModal
        open={!!deleteTarget}
        title="Xóa khóa học"
        message={
          deleteTarget
            ? `Bạn có chắc chắn muốn xóa khóa học "${deleteTarget.title}"? Toàn bộ chương mục, bài giảng, bài tập và tiến độ sinh viên liên quan cũng sẽ bị xóa vĩnh viễn.`
            : ''
        }
        confirmText="Xóa vĩnh viễn"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
