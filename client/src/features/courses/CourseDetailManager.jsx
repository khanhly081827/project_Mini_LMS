import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import coursesApi from './coursesApi';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { formatDateTime, toDateTimeLocal } from '../../utils/formatters';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60';

export default function CourseDetailManager() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [course, setCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [activeTab, setActiveTab] = useState('CONTENT'); // 'CONTENT' | 'STUDENTS'
  const [saving, setSaving] = useState(false);

  // Modal state: 'COURSE' | 'MODULE' | 'LESSON' | 'ASSIGNMENT' | null
  const [activeModal, setActiveModal] = useState(null);

  // Course edit form
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseThumb, setCourseThumb] = useState('');
  const [courseStatus, setCourseStatus] = useState('PUBLISHED');

  // Module form
  const [editingModule, setEditingModule] = useState(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleOrder, setModuleOrder] = useState(1);

  // Lesson form
  const [editingLesson, setEditingLesson] = useState(null);
  const [targetModuleId, setTargetModuleId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonOrder, setLessonOrder] = useState(1);

  // Assignment form
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [targetLessonId, setTargetLessonId] = useState('');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('');
  const [assignMaxScore, setAssignMaxScore] = useState(10);
  const [assignIsActive, setAssignIsActive] = useState(true);

  // Confirm delete dialog
  const [deleteDialog, setDeleteDialog] = useState(null); // { type, id, title }
  const [deleting, setDeleting] = useState(false);

  const loadCourse = useCallback(async () => {
    try {
      setLoading(true);
      const res = await coursesApi.getCourseDetail(courseId);
      if (res.success && res.data) {
        setCourse(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể tải thông tin khóa học');
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  const loadStudents = useCallback(async () => {
    try {
      setLoadingStudents(true);
      const res = await coursesApi.getCourseStudents(courseId);
      if (res.success && Array.isArray(res.data)) {
        setStudents(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể tải danh sách sinh viên');
    } finally {
      setLoadingStudents(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
    loadStudents();
  }, [loadCourse, loadStudents]);

  const allLessons = course?.modules?.flatMap((m) => m.lessons || []) || [];

  // --- Khóa học ---
  const openEditCourse = () => {
    if (!course) return;
    setCourseTitle(course.title || '');
    setCourseDesc(course.description || '');
    setCourseThumb(course.thumbnail_url || '');
    setCourseStatus(course.status || 'PUBLISHED');
    setActiveModal('COURSE');
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!courseTitle.trim()) {
      toast.warning('Vui lòng nhập tên khóa học');
      return;
    }
    try {
      setSaving(true);
      const res = await coursesApi.updateCourse(courseId, {
        title: courseTitle.trim(),
        description: courseDesc.trim(),
        thumbnailUrl: courseThumb.trim(),
        status: courseStatus
      });
      if (res.success) {
        toast.success('Đã cập nhật thông tin khóa học');
        setActiveModal(null);
        await loadCourse();
      }
    } catch (err) {
      toast.error(err.message || 'Không thể cập nhật khóa học');
    } finally {
      setSaving(false);
    }
  };

  // --- Chương mục ---
  const openAddModule = () => {
    setEditingModule(null);
    setModuleTitle('');
    setModuleOrder((course?.modules?.length || 0) + 1);
    setActiveModal('MODULE');
  };

  const openEditModule = (mod) => {
    setEditingModule(mod);
    setModuleTitle(mod.title || '');
    setModuleOrder(mod.order_index || 1);
    setActiveModal('MODULE');
  };

  const handleSaveModule = async (e) => {
    e.preventDefault();
    if (!moduleTitle.trim()) {
      toast.warning('Vui lòng nhập tên chương mục');
      return;
    }
    try {
      setSaving(true);
      if (editingModule) {
        const res = await coursesApi.updateModule(editingModule.id, {
          title: moduleTitle.trim(),
          orderIndex: Number(moduleOrder) || 1
        });
        if (res.success) toast.success('Đã cập nhật chương mục');
      } else {
        const res = await coursesApi.addModule(courseId, {
          title: moduleTitle.trim(),
          orderIndex: Number(moduleOrder) || 1
        });
        if (res.success) toast.success('Đã thêm chương mục mới');
      }
      setActiveModal(null);
      await loadCourse();
    } catch (err) {
      toast.error(err.message || 'Không thể lưu chương mục');
    } finally {
      setSaving(false);
    }
  };

  // --- Bài giảng ---
  const openAddLesson = (presetModuleId = null) => {
    if (!course?.modules || course.modules.length === 0) {
      toast.warning('Vui lòng tạo ít nhất 1 chương mục trước khi thêm bài giảng');
      return;
    }
    const chosenModId = presetModuleId || course.modules[0].id;
    const mod = course.modules.find((m) => m.id === chosenModId);
    setEditingLesson(null);
    setTargetModuleId(String(chosenModId));
    setLessonTitle('');
    setLessonContent('');
    setLessonVideoUrl('');
    setLessonOrder((mod?.lessons?.length || 0) + 1);
    setActiveModal('LESSON');
  };

  const openEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setTargetModuleId(String(lesson.module_id));
    setLessonTitle(lesson.title || '');
    setLessonContent(lesson.content || '');
    setLessonVideoUrl(lesson.video_url || '');
    setLessonOrder(lesson.order_index || 1);
    setActiveModal('LESSON');
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    if (!targetModuleId || !lessonTitle.trim()) {
      toast.warning('Vui lòng chọn chương mục và nhập tiêu đề bài giảng');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        moduleId: Number(targetModuleId),
        title: lessonTitle.trim(),
        content: lessonContent.trim(),
        videoUrl: lessonVideoUrl.trim(),
        orderIndex: Number(lessonOrder) || 1
      };
      if (editingLesson) {
        const res = await coursesApi.updateLesson(editingLesson.id, payload);
        if (res.success) toast.success('Đã cập nhật bài giảng');
      } else {
        const res = await coursesApi.addLesson(payload);
        if (res.success) toast.success('Đã thêm bài giảng mới');
      }
      setActiveModal(null);
      await loadCourse();
    } catch (err) {
      toast.error(err.message || 'Không thể lưu bài giảng');
    } finally {
      setSaving(false);
    }
  };

  // --- Bài tập ---
  const openAddAssignment = (presetLessonId = null) => {
    if (allLessons.length === 0) {
      toast.warning('Vui lòng tạo bài giảng trước khi giao bài tập');
      return;
    }
    const defaultDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    setEditingAssignment(null);
    setTargetLessonId(String(presetLessonId || allLessons[0].id));
    setAssignTitle('');
    setAssignDesc('');
    setAssignDueDate(toDateTimeLocal(defaultDue));
    setAssignMaxScore(10);
    setAssignIsActive(true);
    setActiveModal('ASSIGNMENT');
  };

  const openEditAssignment = (assign) => {
    setEditingAssignment(assign);
    setTargetLessonId(String(assign.lesson_id));
    setAssignTitle(assign.title || '');
    setAssignDesc(assign.description || '');
    setAssignDueDate(toDateTimeLocal(assign.due_date));
    setAssignMaxScore(assign.max_score ?? 10);
    setAssignIsActive(Boolean(assign.is_active));
    setActiveModal('ASSIGNMENT');
  };

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    if (!targetLessonId || !assignTitle.trim() || !assignDueDate) {
      toast.warning('Vui lòng điền đầy đủ tiêu đề bài tập, bài học và hạn nộp');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        lessonId: Number(targetLessonId),
        title: assignTitle.trim(),
        description: assignDesc.trim(),
        dueDate: assignDueDate,
        maxScore: Number(assignMaxScore) || 10,
        isActive: assignIsActive
      };
      if (editingAssignment) {
        const res = await coursesApi.updateAssignment(editingAssignment.id, payload);
        if (res.success) toast.success('Đã cập nhật bài tập');
      } else {
        const res = await coursesApi.addAssignment(payload);
        if (res.success) toast.success('Đã tạo bài tập mới');
      }
      setActiveModal(null);
      await loadCourse();
    } catch (err) {
      toast.error(err.message || 'Không thể lưu bài tập');
    } finally {
      setSaving(false);
    }
  };

  // --- Xác nhận Xóa ---
  const handleConfirmDelete = async () => {
    if (!deleteDialog) return;
    try {
      setDeleting(true);
      if (deleteDialog.type === 'COURSE') {
        const res = await coursesApi.deleteCourse(deleteDialog.id);
        if (res.success) {
          toast.success('Đã xóa khóa học');
          navigate('/instructor/courses');
          return;
        }
      } else if (deleteDialog.type === 'MODULE') {
        const res = await coursesApi.deleteModule(deleteDialog.id);
        if (res.success) toast.success('Đã xóa chương mục');
      } else if (deleteDialog.type === 'LESSON') {
        const res = await coursesApi.deleteLesson(deleteDialog.id);
        if (res.success) toast.success('Đã xóa bài giảng');
      } else if (deleteDialog.type === 'ASSIGNMENT') {
        const res = await coursesApi.deleteAssignment(deleteDialog.id);
        if (res.success) toast.success('Đã xóa bài tập');
      }
      setDeleteDialog(null);
      await loadCourse();
      await loadStudents();
    } catch (err) {
      toast.error(err.message || 'Không thể xóa mục đã chọn');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '80px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
        <div className="spinner"></div>
        <span style={{ color: '#64748b', fontSize: '14px' }}>Đang tải dữ liệu khóa học...</span>
      </div>
    );
  }

  if (!course) {
    return (
      <div style={{ padding: '60px 24px', maxWidth: '700px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: '20px', color: '#0f172a', marginBottom: '12px' }}>Không tìm thấy khóa học</h2>
        <button
          type="button"
          onClick={() => navigate('/instructor/courses')}
          style={{
            backgroundColor: '#2563eb',
            color: '#fff',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          ← Quay lại danh sách khóa học
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '28px 24px', maxWidth: '1180px', margin: '0 auto' }}>
      {/* Thanh quay lại */}
      <div style={{ marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <button
          type="button"
          onClick={() => navigate('/instructor/courses')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#ffffff',
            border: '1px solid #cbd5e1',
            padding: '8px 16px',
            borderRadius: '8px',
            fontSize: '13.5px',
            fontWeight: '600',
            color: '#334155',
            cursor: 'pointer'
          }}
        >
          <span>←</span> Quay lại danh sách khóa học
        </button>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={openEditCourse}
            style={{
              backgroundColor: '#f8fafc',
              color: '#334155',
              border: '1px solid #cbd5e1',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Sửa khóa học
          </button>
          <button
            type="button"
            onClick={() => setDeleteDialog({ type: 'COURSE', id: course.id, title: course.title })}
            style={{
              backgroundColor: '#fef2f2',
              color: '#dc2626',
              border: '1px solid #fecaca',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Xóa khóa học
          </button>
        </div>
      </div>

      {/* Header Khóa học */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '24px',
        display: 'flex',
        gap: '24px',
        alignItems: 'center',
        flexWrap: 'wrap',
        marginBottom: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <img
          src={course.thumbnail_url || DEFAULT_THUMB}
          alt={course.title}
          onError={(e) => { e.currentTarget.src = DEFAULT_THUMB; }}
          style={{ width: '180px', height: '115px', objectFit: 'cover', borderRadius: '10px', flexShrink: 0 }}
        />
        <div style={{ flex: 1, minWidth: '240px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <StatusBadge
              type={course.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT'}
              label={course.status === 'PUBLISHED' ? 'Đang công khai' : 'Bản nháp'}
            />
            <span style={{ fontSize: '12.5px', color: '#64748b' }}>
              {course.modules?.length || 0} chương • {allLessons.length} bài giảng • {students.length} sinh viên đăng ký
            </span>
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px 0' }}>
            {course.title}
          </h1>
          <p style={{ fontSize: '14px', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
            {course.description || 'Chưa có mô tả cho khóa học này.'}
          </p>
        </div>
      </div>

      {/* Tabs chuyển đổi: Nội dung khóa học / Sinh viên đã đăng ký */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '2px solid #e2e8f0', marginBottom: '22px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('CONTENT')}
          style={{
            padding: '10px 18px',
            border: 'none',
            background: 'none',
            fontSize: '14px',
            fontWeight: '700',
            color: activeTab === 'CONTENT' ? '#2563eb' : '#64748b',
            borderBottom: activeTab === 'CONTENT' ? '2px solid #2563eb' : '2px solid transparent',
            marginBottom: '-2px',
            cursor: 'pointer'
          }}
        >
          📚 Nội dung bài giảng & Bài tập
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('STUDENTS');
            loadStudents();
          }}
          style={{
            padding: '10px 18px',
            border: 'none',
            background: 'none',
            fontSize: '14px',
            fontWeight: '700',
            color: activeTab === 'STUDENTS' ? '#2563eb' : '#64748b',
            borderBottom: activeTab === 'STUDENTS' ? '2px solid #2563eb' : '2px solid transparent',
            marginBottom: '-2px',
            cursor: 'pointer'
          }}
        >
          👥 Sinh viên đã đăng ký ({students.length})
        </button>
      </div>

      {activeTab === 'CONTENT' ? (
        <>
          {/* Thanh công cụ thêm mới */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '18px',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <h2 style={{ fontSize: '17.5px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
              Cấu trúc chương trình học ({course.modules?.length || 0} chương)
            </h2>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={openAddModule}
                style={{
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  border: '1px solid #bfdbfe',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                + Thêm chương mục
              </button>

              <button
                type="button"
                onClick={() => openAddLesson()}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                + Thêm bài giảng
              </button>

              <button
                type="button"
                onClick={() => openAddAssignment()}
                style={{
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                + Giao bài tập
              </button>
            </div>
          </div>

          {(!course.modules || course.modules.length === 0) ? (
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px dashed #cbd5e1',
              borderRadius: '12px',
              padding: '48px 24px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>🗂️</div>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                Khóa học chưa có chương mục nào
              </h3>
              <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '16px' }}>
                Hãy thêm chương mục đầu tiên để bắt đầu đăng tải bài giảng và bài tập.
              </p>
              <button
                type="button"
                onClick={openAddModule}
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
                + Thêm chương mục đầu tiên
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {course.modules.map((mod, modIdx) => (
                <div
                  key={mod.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                  }}
                >
                  {/* Tiêu đề Chương */}
                  <div style={{
                    backgroundColor: '#f8fafc',
                    padding: '14px 20px',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{
                        backgroundColor: '#e0e7ff',
                        color: '#4338ca',
                        fontWeight: '700',
                        fontSize: '12px',
                        padding: '3px 8px',
                        borderRadius: '6px'
                      }}>
                        #{mod.order_index || modIdx + 1}
                      </span>
                      <h3 style={{ fontSize: '15.5px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                        {mod.title}
                      </h3>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => openAddLesson(mod.id)}
                        style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#2563eb',
                          backgroundColor: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          padding: '5px 10px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        + Bài giảng
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModule(mod)}
                        style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#334155',
                          backgroundColor: '#ffffff',
                          border: '1px solid #cbd5e1',
                          padding: '5px 10px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteDialog({ type: 'MODULE', id: mod.id, title: mod.title })}
                        style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#dc2626',
                          backgroundColor: '#fef2f2',
                          border: '1px solid #fecaca',
                          padding: '5px 10px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        Xóa
                      </button>
                    </div>
                  </div>

                  {/* Danh sách Bài giảng trong Chương */}
                  <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(!mod.lessons || mod.lessons.length === 0) ? (
                      <div style={{ color: '#94a3b8', fontSize: '13.5px', fontStyle: 'italic', padding: '6px 0' }}>
                        Chưa có bài giảng nào trong chương này.
                      </div>
                    ) : (
                      mod.lessons.map((lesson) => (
                        <div
                          key={lesson.id}
                          style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            padding: '14px 16px',
                            backgroundColor: '#fafbfc'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                              <span style={{ fontSize: '16px' }}>📖</span>
                              <h4 style={{ fontSize: '14.5px', fontWeight: '600', color: '#0f172a', margin: 0 }}>
                                {lesson.title}
                              </h4>
                            </div>

                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                              {lesson.video_url && (
                                <a
                                  href={lesson.video_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontSize: '12px',
                                    color: '#2563eb',
                                    textDecoration: 'none',
                                    backgroundColor: '#eff6ff',
                                    padding: '4px 9px',
                                    borderRadius: '5px',
                                    fontWeight: '600'
                                  }}
                                >
                                  ▶ Video
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => openAddAssignment(lesson.id)}
                                style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: '#047857',
                                  backgroundColor: '#ecfdf5',
                                  border: '1px solid #a7f3d0',
                                  padding: '4px 9px',
                                  borderRadius: '5px',
                                  cursor: 'pointer'
                                }}
                              >
                                + Bài tập
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditLesson(lesson)}
                                style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: '#334155',
                                  backgroundColor: '#ffffff',
                                  border: '1px solid #cbd5e1',
                                  padding: '4px 9px',
                                  borderRadius: '5px',
                                  cursor: 'pointer'
                                }}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteDialog({ type: 'LESSON', id: lesson.id, title: lesson.title })}
                                style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: '#dc2626',
                                  backgroundColor: '#fef2f2',
                                  border: '1px solid #fecaca',
                                  padding: '4px 9px',
                                  borderRadius: '5px',
                                  cursor: 'pointer'
                                }}
                              >
                                Xóa
                              </button>
                            </div>
                          </div>

                          {lesson.content && (
                            <p style={{ fontSize: '13px', color: '#475569', margin: '0 0 8px 0', lineHeight: 1.45 }}>
                              {lesson.content}
                            </p>
                          )}

                          {/* Bài tập thuộc bài giảng */}
                          {lesson.assignments && lesson.assignments.length > 0 && (
                            <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #e2e8f0' }}>
                              <div style={{ fontSize: '12px', fontWeight: '700', color: '#b45309', marginBottom: '8px' }}>
                                📝 BÀI TẬP ĐÃ GIAO ({lesson.assignments.length}):
                              </div>
                              {lesson.assignments.map((assign) => (
                                <div
                                  key={assign.id}
                                  style={{
                                    backgroundColor: '#fffbeb',
                                    border: '1px solid #fde68a',
                                    borderRadius: '6px',
                                    padding: '10px 14px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '10px',
                                    marginBottom: '6px'
                                  }}
                                >
                                  <div>
                                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#92400e', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <span>{assign.title}</span>
                                      {!assign.is_active && (
                                        <span style={{ fontSize: '11px', backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1px 6px', borderRadius: '4px' }}>
                                          Đã đóng
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#b45309', marginTop: '2px' }}>
                                      Hạn nộp: {formatDateTime(assign.due_date)} • Điểm tối đa: {assign.max_score}đ
                                    </div>
                                  </div>

                                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                    <Link
                                      to="/instructor/grading"
                                      style={{
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#d97706',
                                        textDecoration: 'none',
                                        backgroundColor: '#ffffff',
                                        border: '1px solid #fcd34d',
                                        padding: '4px 9px',
                                        borderRadius: '5px'
                                      }}
                                    >
                                      Chấm bài →
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => openEditAssignment(assign)}
                                      style={{
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#334155',
                                        backgroundColor: '#ffffff',
                                        border: '1px solid #cbd5e1',
                                        padding: '4px 9px',
                                        borderRadius: '5px',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Sửa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteDialog({ type: 'ASSIGNMENT', id: assign.id, title: assign.title })}
                                      style={{
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#dc2626',
                                        backgroundColor: '#fef2f2',
                                        border: '1px solid #fecaca',
                                        padding: '4px 9px',
                                        borderRadius: '5px',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Xóa
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* TAB: DANH SÁCH SINH VIÊN ĐÃ ĐĂNG KÝ */
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div style={{ padding: '16px 22px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '16.5px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
              Danh sách sinh viên đã đăng ký ({students.length})
            </h2>
            <button
              type="button"
              onClick={loadStudents}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #cbd5e1',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12.5px',
                fontWeight: '600',
                color: '#334155',
                cursor: 'pointer'
              }}
            >
              Làm mới
            </button>
          </div>

          {loadingStudents ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Đang tải danh sách sinh viên...</div>
          ) : students.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', color: '#64748b' }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>👥</div>
              <p style={{ margin: 0 }}>Chưa có sinh viên nào đăng ký khóa học này.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '12px 18px', fontWeight: '600' }}>Sinh viên</th>
                    <th style={{ padding: '12px 18px', fontWeight: '600' }}>Email</th>
                    <th style={{ padding: '12px 18px', fontWeight: '600' }}>Ngày đăng ký</th>
                    <th style={{ padding: '12px 18px', fontWeight: '600', minWidth: '180px' }}>Tiến độ học tập</th>
                    <th style={{ padding: '12px 18px', fontWeight: '600' }}>Bài tập đã nộp</th>
                    <th style={{ padding: '12px 18px', fontWeight: '600' }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((stu) => (
                    <tr key={stu.student_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={stu.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(stu.full_name)}`}
                            alt={stu.full_name}
                            style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <span style={{ fontWeight: '600', color: '#0f172a' }}>{stu.full_name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 18px', color: '#475569' }}>{stu.email}</td>
                      <td style={{ padding: '14px 18px', color: '#475569' }}>{formatDateTime(stu.enrolled_at)}</td>
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                          <span>{stu.completed_lessons}/{stu.total_lessons} bài</span>
                          <span style={{ fontWeight: '700', color: stu.progress_percent === 100 ? '#059669' : '#2563eb' }}>
                            {stu.progress_percent}%
                          </span>
                        </div>
                        <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{
                            width: `${stu.progress_percent}%`,
                            height: '100%',
                            backgroundColor: stu.progress_percent === 100 ? '#059669' : '#2563eb'
                          }} />
                        </div>
                      </td>
                      <td style={{ padding: '14px 18px', color: '#334155', fontWeight: '500' }}>
                        {stu.submitted_count} bài nộp
                      </td>
                      <td style={{ padding: '14px 18px' }}>
                        <StatusBadge
                          type={stu.progress_percent === 100 ? 'COMPLETED' : 'ACTIVE'}
                          label={stu.progress_percent === 100 ? 'Hoàn thành' : 'Đang học'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============ MODAL SỬA KHÓA HỌC ============ */}
      {activeModal === 'COURSE' && (
        <ModalWrapper title="Chỉnh sửa thông tin khóa học" onClose={() => setActiveModal(null)}>
          <form onSubmit={handleSaveCourse} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Tên khóa học *</label>
              <input type="text" value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} style={inputStyle} autoFocus />
            </div>
            <div>
              <label style={labelStyle}>Mô tả khóa học</label>
              <textarea rows="3" value={courseDesc} onChange={(e) => setCourseDesc(e.target.value)} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>
            <div>
              <label style={labelStyle}>Ảnh bìa (URL)</label>
              <input type="url" value={courseThumb} onChange={(e) => setCourseThumb(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Trạng thái</label>
              <select value={courseStatus} onChange={(e) => setCourseStatus(e.target.value)} style={inputStyle}>
                <option value="PUBLISHED">Công khai (Sinh viên thấy ngay)</option>
                <option value="DRAFT">Bản nháp (Ẩn với sinh viên)</option>
              </select>
            </div>
            <ModalFooter saving={saving} onCancel={() => setActiveModal(null)} submitText="Lưu thay đổi" />
          </form>
        </ModalWrapper>
      )}

      {/* ============ MODAL THÊM / SỬA CHƯƠNG MỤC ============ */}
      {activeModal === 'MODULE' && (
        <ModalWrapper title={editingModule ? 'Sửa chương mục' : 'Thêm chương mục mới'} onClose={() => setActiveModal(null)}>
          <form onSubmit={handleSaveModule} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Tên chương mục *</label>
              <input
                type="text"
                placeholder="Ví dụ: Chương 3: Xác thực JWT & Bảo mật"
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
                style={inputStyle}
                autoFocus
              />
            </div>
            <div>
              <label style={labelStyle}>Thứ tự hiển thị</label>
              <input type="number" min="1" value={moduleOrder} onChange={(e) => setModuleOrder(e.target.value)} style={inputStyle} />
            </div>
            <ModalFooter saving={saving} onCancel={() => setActiveModal(null)} submitText={editingModule ? 'Cập nhật chương' : 'Lưu chương'} />
          </form>
        </ModalWrapper>
      )}

      {/* ============ MODAL THÊM / SỬA BÀI GIẢNG ============ */}
      {activeModal === 'LESSON' && (
        <ModalWrapper title={editingLesson ? 'Chỉnh sửa bài giảng' : 'Thêm bài giảng mới'} onClose={() => setActiveModal(null)}>
          <form onSubmit={handleSaveLesson} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Thuộc chương mục *</label>
              <select value={targetModuleId} onChange={(e) => setTargetModuleId(e.target.value)} style={inputStyle}>
                {course.modules?.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Tiêu đề bài giảng *</label>
              <input
                type="text"
                placeholder="Ví dụ: Bài 3: Phân quyền vai trò với Middleware"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                style={inputStyle}
                autoFocus
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Link Video bài giảng (YouTube URL)</label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={lessonVideoUrl}
                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Thứ tự</label>
                <input type="number" min="1" value={lessonOrder} onChange={(e) => setLessonOrder(e.target.value)} style={inputStyle} />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Nội dung chi tiết / Tóm tắt bài học</label>
              <textarea
                rows="4"
                placeholder="Nội dung kiến thức trọng tâm của bài..."
                value={lessonContent}
                onChange={(e) => setLessonContent(e.target.value)}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            <ModalFooter saving={saving} onCancel={() => setActiveModal(null)} submitText={editingLesson ? 'Cập nhật bài giảng' : 'Lưu bài giảng'} />
          </form>
        </ModalWrapper>
      )}

      {/* ============ MODAL THÊM / SỬA BÀI TẬP ============ */}
      {activeModal === 'ASSIGNMENT' && (
        <ModalWrapper title={editingAssignment ? 'Chỉnh sửa bài tập' : 'Giao bài tập mới'} onClose={() => setActiveModal(null)}>
          <form onSubmit={handleSaveAssignment} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Gắn với bài giảng *</label>
              <select value={targetLessonId} onChange={(e) => setTargetLessonId(e.target.value)} style={inputStyle}>
                {allLessons.map((les) => (
                  <option key={les.id} value={les.id}>{les.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Tiêu đề bài tập *</label>
              <input
                type="text"
                placeholder="Ví dụ: Bài tập thực hành 2"
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                style={inputStyle}
                autoFocus
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Hạn nộp *</label>
                <input type="datetime-local" value={assignDueDate} onChange={(e) => setAssignDueDate(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Điểm tối đa</label>
                <input type="number" min="1" max="100" step="0.5" value={assignMaxScore} onChange={(e) => setAssignMaxScore(e.target.value)} style={inputStyle} />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Yêu cầu & Hướng dẫn nộp bài</label>
              <textarea
                rows="3"
                placeholder="Yêu cầu sinh viên nộp file .zip, .pdf, .docx..."
                value={assignDesc}
                onChange={(e) => setAssignDesc(e.target.value)}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            {editingAssignment && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={assignIsActive}
                  onChange={(e) => setAssignIsActive(e.target.checked)}
                />
                Mở nhận bài nộp từ sinh viên
              </label>
            )}
            <ModalFooter saving={saving} onCancel={() => setActiveModal(null)} submitText={editingAssignment ? 'Cập nhật bài tập' : 'Tạo bài tập'} submitColor="#059669" />
          </form>
        </ModalWrapper>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        open={!!deleteDialog}
        title={
          deleteDialog?.type === 'COURSE' ? 'Xóa khóa học'
            : deleteDialog?.type === 'MODULE' ? 'Xóa chương mục'
              : deleteDialog?.type === 'LESSON' ? 'Xóa bài giảng'
                : 'Xóa bài tập'
        }
        message={deleteDialog ? `Bạn có chắc chắn muốn xóa "${deleteDialog.title}"? Dữ liệu liên quan sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu.` : ''}
        confirmText="Xóa"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialog(null)}
      />
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: '600',
  marginBottom: '6px',
  color: '#334155'
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  fontSize: '14px',
  boxSizing: 'border-box'
};

function ModalWrapper({ title, onClose, children }) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
      }}
      onClick={onClose}
    >
      <div
        style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '24px', width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 35px rgba(15,23,42,0.2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '18px', color: '#0f172a' }}>
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
}

function ModalFooter({ saving, onCancel, submitText, submitColor = '#2563eb' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
      <button
        type="button"
        disabled={saving}
        onClick={onCancel}
        style={{ padding: '9px 16px', border: '1px solid #cbd5e1', borderRadius: '8px', backgroundColor: '#f8fafc', color: '#475569', fontWeight: '600', cursor: 'pointer' }}
      >
        Hủy
      </button>
      <button
        type="submit"
        disabled={saving}
        style={{ padding: '9px 18px', border: 'none', borderRadius: '8px', backgroundColor: submitColor, color: '#ffffff', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}
      >
        {saving ? 'Đang lưu...' : submitText}
      </button>
    </div>
  );
}
