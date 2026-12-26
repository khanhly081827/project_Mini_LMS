import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import coursesApi from '../courses/coursesApi';
import lessonsApi from './lessonsApi';
import assignmentsApi from '../assignments/assignmentsApi';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import CertificateModal from '../../components/CertificateModal';
import {
  formatDateTime,
  toYouTubeEmbedUrl,
  isValidSubmissionFileName,
  MAX_SUBMISSION_SIZE_BYTES,
  ALLOWED_SUBMISSION_EXTENSIONS
} from '../../utils/formatters';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60';

export default function StudentCourseStudy() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [togglingProgress, setTogglingProgress] = useState(false);

  // Enroll / Unenroll
  const [enrolling, setEnrolling] = useState(false);
  const [confirmUnenroll, setConfirmUnenroll] = useState(false);

  // Certificate
  const [certificate, setCertificate] = useState(null);
  const [loadingCert, setLoadingCert] = useState(false);

  // Submission state keyed by assignment id
  const [subFiles, setSubFiles] = useState({});
  const [subAnswers, setSubAnswers] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  const loadCourse = useCallback(async (preserveSelectedId = false) => {
    try {
      setLoading(true);
      const res = await coursesApi.getCourseDetail(courseId);
      if (res.success && res.data) {
        setCourse(res.data);
        const flat = res.data.modules?.flatMap((m) => m.lessons || []) || [];
        if (flat.length > 0) {
          setSelectedLessonId((prev) => {
            if (preserveSelectedId && prev && flat.some((l) => l.id === prev)) {
              return prev;
            }
            return flat[0].id;
          });
        } else {
          setSelectedLessonId(null);
        }
      }
    } catch (err) {
      toast.error(err.message || 'Không thể tải nội dung khóa học');
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse(false);
  }, [loadCourse]);

  // Danh sách phẳng các bài học để điều hướng Bài trước / Bài tiếp theo
  const flatLessons = useMemo(() => {
    if (!course?.modules) return [];
    return course.modules.flatMap((m) =>
      (m.lessons || []).map((les) => ({ ...les, module_title: m.title }))
    );
  }, [course]);

  const currentIndex = flatLessons.findIndex((l) => l.id === selectedLessonId);
  const selectedLesson = currentIndex >= 0 ? flatLessons[currentIndex] : null;
  const prevLesson = currentIndex > 0 ? flatLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && currentIndex < flatLessons.length - 1 ? flatLessons[currentIndex + 1] : null;

  const totalLessons = course?.total_lessons ?? flatLessons.length;
  const completedLessons = course?.completed_lessons ?? flatLessons.filter((l) => l.is_completed).length;
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const canGetCertificate = course?.is_enrolled && totalLessons > 0 && progressPercent === 100;

  const handleEnroll = async () => {
    try {
      setEnrolling(true);
      const res = await coursesApi.enrollCourse(courseId);
      if (res.success) {
        toast.success(res.message || 'Đăng ký khóa học thành công!');
        await loadCourse(true);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể đăng ký khóa học');
    } finally {
      setEnrolling(false);
    }
  };

  const handleConfirmUnenroll = async () => {
    try {
      setEnrolling(true);
      const res = await coursesApi.unenrollCourse(courseId);
      if (res.success) {
        toast.success('Đã hủy đăng ký khóa học');
        setConfirmUnenroll(false);
        navigate('/student/courses');
      }
    } catch (err) {
      toast.error(err.message || 'Không thể hủy đăng ký khóa học');
    } finally {
      setEnrolling(false);
    }
  };

  const handleToggleComplete = async (lesson) => {
    if (!lesson) return;
    const nextState = !lesson.is_completed;
    try {
      setTogglingProgress(true);
      const res = await lessonsApi.updateLessonProgress(lesson.id, nextState);
      if (res.success && res.data) {
        setCourse((prev) => ({
          ...prev,
          completed_lessons: res.data.completedLessons,
          total_lessons: res.data.totalLessons,
          progress_percent: res.data.progressPercent,
          completed_at: res.data.courseCompletedAt,
          modules: prev.modules.map((mod) => ({
            ...mod,
            lessons: mod.lessons.map((les) =>
              les.id === lesson.id
                ? { ...les, is_completed: res.data.isCompleted, completed_at: res.data.completedAt }
                : les
            )
          }))
        }));

        if (res.data.progressPercent === 100) {
          toast.success('Chúc mừng! Bạn đã hoàn thành 100% khóa học và có thể nhận chứng chỉ!');
        } else {
          toast.success(res.message);
        }
      }
    } catch (err) {
      toast.error(err.message || 'Không thể lưu tiến độ bài học');
    } finally {
      setTogglingProgress(false);
    }
  };

  const handleGetCertificate = async () => {
    try {
      setLoadingCert(true);
      const res = await coursesApi.getCertificate(courseId);
      if (res.success && res.data) {
        setCertificate(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Chưa đủ điều kiện nhận chứng chỉ');
    } finally {
      setLoadingCert(false);
    }
  };

  const handleFileChange = (assignmentId, file) => {
    if (!file) {
      setSubFiles((prev) => ({ ...prev, [assignmentId]: null }));
      return;
    }
    if (!isValidSubmissionFileName(file.name)) {
      toast.warning(`Định dạng file không hợp lệ. Chỉ chấp nhận: ${ALLOWED_SUBMISSION_EXTENSIONS.join(', ')}`);
      return;
    }
    if (file.size > MAX_SUBMISSION_SIZE_BYTES) {
      toast.warning('Dung lượng file vượt quá giới hạn tối đa 20MB');
      return;
    }
    setSubFiles((prev) => ({ ...prev, [assignmentId]: file }));
  };

  const handleSubmitAssignment = async (assign) => {
    const file = subFiles[assign.id];
    const answerText = (subAnswers[assign.id] || '').trim();

    if (!file && !answerText) {
      toast.warning('Vui lòng chọn file bài làm hoặc nhập nội dung câu trả lời');
      return;
    }

    try {
      setSubmittingId(assign.id);
      const res = await assignmentsApi.submitAssignment(assign.id, {
        fileName: file ? file.name : null,
        fileUrl: file ? `/uploads/submissions/${file.name}` : null,
        selectedAnswer: answerText || null
      });

      if (res.success && res.data?.submission) {
        toast.success(res.message || 'Nộp bài tập thành công!');
        setSubFiles((prev) => ({ ...prev, [assign.id]: null }));
        setSubAnswers((prev) => ({ ...prev, [assign.id]: '' }));
        setCourse((prev) => ({
          ...prev,
          modules: prev.modules.map((mod) => ({
            ...mod,
            lessons: mod.lessons.map((les) => ({
              ...les,
              assignments: (les.assignments || []).map((a) =>
                a.id === assign.id ? { ...a, submission: res.data.submission } : a
              )
            }))
          }))
        }));
      }
    } catch (err) {
      toast.error(err.message || 'Nộp bài tập thất bại');
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '80px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
        <div className="spinner"></div>
        <span style={{ color: '#64748b', fontSize: '14px' }}>Đang tải nội dung khóa học...</span>
      </div>
    );
  }

  if (!course) {
    return (
      <div style={{ padding: '60px 24px', maxWidth: '680px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: '20px', color: '#0f172a', marginBottom: '12px' }}>Không tìm thấy khóa học</h2>
        <button
          type="button"
          onClick={() => navigate('/student/explore')}
          style={{ backgroundColor: '#2563eb', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}
        >
          ← Quay lại Khám phá khóa học
        </button>
      </div>
    );
  }

  // CHẾ ĐỘ XEM CHI TIẾT (nếu sinh viên CHƯA đăng ký khóa học)
  if (!course.is_enrolled) {
    return (
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '28px 24px' }}>
        <button
          type="button"
          onClick={() => navigate('/student/explore')}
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
            cursor: 'pointer',
            marginBottom: '20px'
          }}
        >
          ← Quay lại Khám phá Khóa học
        </button>

        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          overflow: 'hidden',
          marginBottom: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            <img
              src={course.thumbnail_url || DEFAULT_THUMB}
              alt={course.title}
              onError={(e) => { e.currentTarget.src = DEFAULT_THUMB; }}
              style={{ width: '100%', height: '100%', minHeight: '240px', maxHeight: '320px', objectFit: 'cover' }}
            />
            <div style={{ padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#2563eb', textTransform: 'uppercase', marginBottom: '8px' }}>
                Chi tiết khóa học
              </span>
              <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px 0' }}>
                {course.title}
              </h1>
              <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.55, margin: '0 0 14px 0' }}>
                {course.description || 'Chưa có mô tả chi tiết cho khóa học này.'}
              </p>
              <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                <span>👨‍🏫 {course.instructor_name}</span>
                <span>📚 {course.modules?.length || 0} chương</span>
                <span>🎥 {totalLessons} bài giảng</span>
                <span>👥 {course.student_count} học viên</span>
              </div>
              <button
                type="button"
                disabled={enrolling}
                onClick={handleEnroll}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: '700',
                  cursor: enrolling ? 'not-allowed' : 'pointer',
                  width: 'fit-content',
                  opacity: enrolling ? 0.7 : 1
                }}
              >
                {enrolling ? 'Đang đăng ký...' : 'Đăng ký học ngay'}
              </button>
            </div>
          </div>
        </div>

        {/* Xem trước nội dung khóa học */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '24px'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '16px' }}>
            Nội dung chương trình học ({course.modules?.length || 0} chương • {totalLessons} bài giảng)
          </h2>

          {(!course.modules || course.modules.length === 0) ? (
            <p style={{ color: '#64748b', margin: 0 }}>Giảng viên đang cập nhật nội dung bài giảng cho khóa học này.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {course.modules.map((mod, idx) => (
                <div key={mod.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                  <div style={{ backgroundColor: '#f8fafc', padding: '12px 16px', fontWeight: '700', fontSize: '14.5px', color: '#1e293b' }}>
                    Chương {mod.order_index || idx + 1}: {mod.title}
                  </div>
                  <div style={{ padding: '10px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {(mod.lessons || []).length === 0 ? (
                      <span style={{ fontSize: '13px', color: '#94a3b8', fontStyle: 'italic' }}>Chưa có bài giảng</span>
                    ) : (
                      mod.lessons.map((les) => (
                        <div key={les.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13.5px', color: '#334155', padding: '4px 0' }}>
                          <span>📖 {les.title}</span>
                          {les.assignments?.length > 0 && (
                            <span style={{ fontSize: '12px', color: '#b45309', fontWeight: '600' }}>
                              📝 {les.assignments.length} bài tập
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // CHẾ ĐỘ HỌC BÀI TRỰC TUYẾN (đã đăng ký)
  const embedVideoUrl = selectedLesson ? toYouTubeEmbedUrl(selectedLesson.video_url) : '';

  return (
    <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '24px' }}>
      {/* Thanh điều hướng trên */}
      <div style={{
        marginBottom: '18px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <button
          type="button"
          onClick={() => navigate('/student/courses')}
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
          ← Quay lại Khóa học của tôi
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {canGetCertificate && (
            <button
              type="button"
              disabled={loadingCert}
              onClick={handleGetCertificate}
              style={{
                backgroundColor: '#f59e0b',
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: '700',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(245,158,11,0.3)'
              }}
            >
              {loadingCert ? 'Đang tạo...' : '🏆 Nhận / In chứng chỉ'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmUnenroll(true)}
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
            Hủy đăng ký
          </button>
        </div>
      </div>

      {/* Thanh tiến độ tổng quan */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '16px 20px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div>
          <h1 style={{ fontSize: '19px', fontWeight: '700', color: '#0f172a', margin: '0 0 2px 0' }}>
            {course.title}
          </h1>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            Giảng viên: <strong>{course.instructor_name}</strong>
          </span>
        </div>

        <div style={{ minWidth: '240px', flex: '0 1 320px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#475569', marginBottom: '5px' }}>
            <span>Tiến độ hoàn thành ({completedLessons}/{totalLessons} bài)</span>
            <strong style={{ color: progressPercent === 100 ? '#059669' : '#2563eb' }}>{progressPercent}%</strong>
          </div>
          <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
            <div style={{
              width: `${progressPercent}%`,
              height: '100%',
              backgroundColor: progressPercent === 100 ? '#059669' : '#2563eb',
              transition: 'width 0.3s ease'
            }} />
          </div>
        </div>
      </div>

      {!selectedLesson ? (
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px dashed #cbd5e1',
          borderRadius: '12px',
          padding: '60px 24px',
          textAlign: 'center',
          color: '#64748b'
        }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>📚</div>
          <h3 style={{ color: '#334155', marginBottom: '6px' }}>Khóa học chưa có bài giảng nào</h3>
          <p style={{ margin: 0 }}>Vui lòng quay lại sau khi giảng viên đăng tải nội dung bài học.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 330px', gap: '22px', alignItems: 'start' }}>
          {/* CỘT TRÁI: Video, Nội dung, Điều hướng, Bài tập */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Khung Video */}
            {embedVideoUrl ? (
              <div style={{
                backgroundColor: '#000000',
                borderRadius: '12px',
                overflow: 'hidden',
                aspectRatio: '16 / 9',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }}>
                <iframe
                  src={embedVideoUrl}
                  title={selectedLesson.title}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div style={{
                backgroundColor: '#f1f5f9',
                borderRadius: '12px',
                padding: '48px 24px',
                textAlign: 'center',
                color: '#64748b',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ fontSize: '36px', marginBottom: '8px' }}>📖</div>
                <div>Bài học dạng tài liệu đọc (không có video đính kèm)</div>
              </div>
            )}

            {/* Chi tiết Bài học & Nút Hoàn thành / Điều hướng */}
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '24px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#2563eb', marginBottom: '4px' }}>
                    {selectedLesson.module_title} • Bài {currentIndex + 1}/{flatLessons.length}
                  </div>
                  <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                    {selectedLesson.title}
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={togglingProgress}
                  onClick={() => handleToggleComplete(selectedLesson)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    cursor: togglingProgress ? 'not-allowed' : 'pointer',
                    border: selectedLesson.is_completed ? '1px solid #a7f3d0' : 'none',
                    backgroundColor: selectedLesson.is_completed ? '#ecfdf5' : '#2563eb',
                    color: selectedLesson.is_completed ? '#065f46' : '#ffffff'
                  }}
                >
                  {togglingProgress
                    ? 'Đang lưu...'
                    : (selectedLesson.is_completed ? '✓ Đã hoàn thành' : 'Đánh dấu hoàn thành')}
                </button>
              </div>

              <p style={{ fontSize: '14.5px', color: '#475569', lineHeight: 1.65, whiteSpace: 'pre-line', margin: '0 0 20px 0' }}>
                {selectedLesson.content || 'Chưa có nội dung mô tả cho bài giảng này.'}
              </p>

              {/* Điều hướng Bài trước / Bài tiếp theo */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                paddingTop: '16px',
                borderTop: '1px solid #e2e8f0',
                flexWrap: 'wrap'
              }}>
                <button
                  type="button"
                  disabled={!prevLesson}
                  onClick={() => prevLesson && setSelectedLessonId(prevLesson.id)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: prevLesson ? '#ffffff' : '#f8fafc',
                    color: prevLesson ? '#1e293b' : '#94a3b8',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    cursor: prevLesson ? 'pointer' : 'not-allowed'
                  }}
                >
                  ← Bài trước
                </button>

                <button
                  type="button"
                  disabled={!nextLesson}
                  onClick={() => nextLesson && setSelectedLessonId(nextLesson.id)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: nextLesson ? '#2563eb' : '#cbd5e1',
                    color: '#ffffff',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    cursor: nextLesson ? 'pointer' : 'not-allowed'
                  }}
                >
                  Bài tiếp theo →
                </button>
              </div>
            </div>

            {/* Phần Bài tập gắn với bài giảng */}
            {selectedLesson.assignments && selectedLesson.assignments.length > 0 && (
              <div style={{
                border: '1px solid #fde68a',
                borderRadius: '12px',
                padding: '24px',
                background: 'linear-gradient(to bottom, #fffbeb, #ffffff)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <span style={{ fontSize: '20px' }}>📝</span>
                  <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#92400e', margin: 0 }}>
                    Bài tập của bài học ({selectedLesson.assignments.length})
                  </h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {selectedLesson.assignments.map((assign) => {
                    const submission = assign.submission;
                    const chosenFile = subFiles[assign.id];
                    const typedAnswer = subAnswers[assign.id] || '';
                    const isGraded = submission && submission.score !== null && submission.score !== undefined;

                    return (
                      <div
                        key={assign.id}
                        style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #fde68a',
                          borderRadius: '10px',
                          padding: '18px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                          <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                            {assign.title}
                          </h4>
                          {!assign.is_active && <StatusBadge type="LATE" label="Đã đóng" />}
                        </div>

                        {assign.description && (
                          <p style={{ fontSize: '13.5px', color: '#475569', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                            {assign.description}
                          </p>
                        )}
                        <div style={{ fontSize: '12.5px', color: '#b45309', fontWeight: '500', marginBottom: '12px' }}>
                          ⏰ Hạn nộp: {formatDateTime(assign.due_date)} • Thang điểm: {assign.max_score}đ
                        </div>

                        {/* Hiển thị bài nộp hiện tại */}
                        {submission && (
                          <div style={{
                            backgroundColor: isGraded ? '#ecfdf5' : '#eff6ff',
                            border: `1px solid ${isGraded ? '#a7f3d0' : '#bfdbfe'}`,
                            borderRadius: '8px',
                            padding: '12px 14px',
                            marginBottom: isGraded ? 0 : '12px'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                              <span style={{ fontWeight: '600', color: isGraded ? '#065f46' : '#1d4ed8', fontSize: '13.5px' }}>
                                ✅ Đã nộp bài ({submission.submit_status === 'LATE' ? 'Nộp muộn' : 'Đúng hạn'})
                              </span>
                              {isGraded ? (
                                <strong style={{ fontSize: '15px', color: '#047857' }}>
                                  Điểm: {submission.score} / {assign.max_score}
                                </strong>
                              ) : (
                                <StatusBadge type="PENDING" label="Chờ giảng viên chấm" />
                              )}
                            </div>
                            {submission.file_name && (
                              <div style={{ fontSize: '13px', color: '#334155' }}>📦 File: <strong>{submission.file_name}</strong></div>
                            )}
                            {submission.selected_answer && (
                              <div style={{ fontSize: '13px', color: '#334155', marginTop: '2px' }}>💬 Nội dung: {submission.selected_answer}</div>
                            )}
                            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                              Nộp lúc: {formatDateTime(submission.submitted_at)}
                            </div>
                            {submission.feedback && (
                              <div style={{ fontSize: '13px', color: '#047857', borderTop: '1px dashed #a7f3d0', paddingTop: '8px', marginTop: '8px' }}>
                                <strong>Nhận xét của Giảng viên:</strong> “{submission.feedback}”
                              </div>
                            )}
                          </div>
                        )}

                        {/* Form nộp / cập nhật bài làm (nếu bài đang mở và chưa chấm điểm) */}
                        {assign.is_active && !isGraded && (
                          <div style={{
                            border: '1.5px dashed #cbd5e1',
                            borderRadius: '8px',
                            padding: '14px',
                            backgroundColor: '#f8fafc',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px'
                          }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '600', color: '#334155', marginBottom: '4px' }}>
                                Nội dung / Ghi chú bài làm
                              </label>
                              <textarea
                                rows="2"
                                placeholder="Nhập câu trả lời hoặc ghi chú kèm theo bài nộp..."
                                value={typedAnswer}
                                onChange={(e) => setSubAnswers((prev) => ({ ...prev, [assign.id]: e.target.value }))}
                                style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', resize: 'vertical' }}
                              />
                            </div>

                            <div>
                              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '600', color: '#334155', marginBottom: '4px' }}>
                                Đính kèm file ({ALLOWED_SUBMISSION_EXTENSIONS.join(', ')}, tối đa 20MB)
                              </label>
                              <input
                                type="file"
                                accept={ALLOWED_SUBMISSION_EXTENSIONS.join(',')}
                                onChange={(e) => handleFileChange(assign.id, e.target.files?.[0] || null)}
                                style={{ fontSize: '13px' }}
                              />
                              {chosenFile && (
                                <div style={{ fontSize: '12px', color: '#059669', marginTop: '4px' }}>
                                  Đã chọn: {chosenFile.name}
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={submittingId === assign.id}
                              onClick={() => handleSubmitAssignment(assign)}
                              style={{
                                backgroundColor: '#2563eb',
                                color: '#ffffff',
                                border: 'none',
                                padding: '9px 16px',
                                borderRadius: '6px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: submittingId === assign.id ? 'not-allowed' : 'pointer',
                                width: 'fit-content'
                              }}
                            >
                              {submittingId === assign.id
                                ? 'Đang gửi...'
                                : (submission ? 'Cập nhật bài nộp' : 'Nộp bài tập')}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: Mục lục bài học */}
          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '18px',
            position: 'sticky',
            top: '80px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '15.5px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                Mục lục khóa học
              </h3>
              <span style={{ fontSize: '12px', fontWeight: '700', color: progressPercent === 100 ? '#059669' : '#2563eb' }}>
                {progressPercent}%
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {course.modules?.map((mod, modIdx) => (
                <div key={mod.id}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                    Chương {mod.order_index || modIdx + 1}: {mod.title}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {(mod.lessons || []).map((les) => {
                      const isSelected = selectedLesson?.id === les.id;
                      return (
                        <button
                          type="button"
                          key={les.id}
                          onClick={() => setSelectedLessonId(les.id)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            backgroundColor: isSelected ? '#eff6ff' : '#f8fafc',
                            border: isSelected ? '1px solid #93c5fd' : '1px solid transparent',
                            fontSize: '13px',
                            fontWeight: isSelected ? '600' : '400',
                            color: isSelected ? '#1d4ed8' : '#334155'
                          }}
                        >
                          <span style={{ fontSize: '14px', flexShrink: 0 }}>
                            {les.is_completed ? '✅' : '⚪'}
                          </span>
                          <span style={{ flex: 1, lineHeight: 1.35 }}>{les.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Nút nhận chứng chỉ ở sidebar */}
            <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
              <button
                type="button"
                disabled={!canGetCertificate || loadingCert}
                onClick={handleGetCertificate}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: canGetCertificate ? '#f59e0b' : '#e2e8f0',
                  color: canGetCertificate ? '#ffffff' : '#64748b',
                  fontSize: '13.5px',
                  fontWeight: '700',
                  cursor: canGetCertificate ? 'pointer' : 'not-allowed'
                }}
              >
                {canGetCertificate
                  ? (loadingCert ? 'Đang tải chứng chỉ...' : '🏆 Xem & In chứng chỉ')
                  : `🔒 Hoàn thành 100% để nhận chứng chỉ (${progressPercent}%)`}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmUnenroll}
        title="Hủy đăng ký khóa học"
        message={`Bạn có chắc chắn muốn hủy đăng ký khóa học "${course.title}"?`}
        confirmText="Hủy đăng ký"
        danger
        loading={enrolling}
        onConfirm={handleConfirmUnenroll}
        onCancel={() => setConfirmUnenroll(false)}
      />

      <CertificateModal
        certificate={certificate}
        onClose={() => setCertificate(null)}
      />
    </div>
  );
}
