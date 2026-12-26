import React, { useState, useEffect, useCallback } from 'react';
import coursesApi from '../courses/coursesApi';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { formatDateTime } from '../../utils/formatters';

export default function InstructorGrading() {
  const toast = useToast();

  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'UNGRADED' | 'GRADED'
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedSub, setSelectedSub] = useState(null);
  const [gradeScore, setGradeScore] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const loadSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await coursesApi.getInstructorSubmissions();
      if (res.success && Array.isArray(res.data)) {
        setSubmissions(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể tải danh sách bài nộp');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const openGradeModal = (sub) => {
    setSelectedSub(sub);
    setGradeScore(sub.score !== null && sub.score !== undefined ? String(sub.score) : '');
    setGradeFeedback(sub.feedback || '');
  };

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!selectedSub) return;

    const maxScore = Number(selectedSub.max_score) || 10;
    const numScore = parseFloat(gradeScore);
    if (gradeScore === '' || isNaN(numScore) || numScore < 0 || numScore > maxScore) {
      toast.warning(`Vui lòng nhập điểm hợp lệ từ 0 đến ${maxScore}`);
      return;
    }

    try {
      setSaving(true);
      const res = await coursesApi.gradeSubmission(selectedSub.id, {
        score: numScore,
        feedback: gradeFeedback.trim()
      });

      if (res.success) {
        setSubmissions((prev) =>
          prev.map((item) =>
            item.id === selectedSub.id
              ? {
                  ...item,
                  score: numScore,
                  feedback: gradeFeedback.trim(),
                  graded_at: res.data?.graded_at || new Date().toISOString()
                }
              : item
          )
        );
        toast.success(`Đã lưu điểm ${numScore}/${maxScore} cho sinh viên ${selectedSub.student_name}`);
        setSelectedSub(null);
      }
    } catch (err) {
      toast.error(err.message || 'Không thể lưu điểm');
    } finally {
      setSaving(false);
    }
  };

  const filteredSubmissions = submissions.filter((sub) => {
    if (filterStatus === 'UNGRADED' && sub.score !== null) return false;
    if (filterStatus === 'GRADED' && sub.score === null) return false;

    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (sub.student_name || '').toLowerCase().includes(q) ||
      (sub.student_email || '').toLowerCase().includes(q) ||
      (sub.assignment_title || '').toLowerCase().includes(q) ||
      (sub.course_title || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ padding: '32px 24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
            Chấm điểm & Bài nộp Sinh viên
          </h1>
          <StatusBadge type="INSTRUCTOR" label="Giảng viên" />
        </div>
        <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>
          Xem bài làm sinh viên đã nộp, chấm điểm và gửi nhận xét trực tiếp vào cơ sở dữ liệu.
        </p>
      </div>

      {/* Bộ lọc */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="🔍 Tìm theo tên sinh viên, bài tập, khóa học..."
          style={{
            flex: 1,
            minWidth: '260px',
            maxWidth: '400px',
            padding: '10px 14px',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            fontSize: '14px',
            backgroundColor: '#ffffff'
          }}
        />
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { key: 'ALL', label: 'Tất cả' },
            { key: 'UNGRADED', label: 'Chưa chấm' },
            { key: 'GRADED', label: 'Đã chấm' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterStatus(tab.key)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: filterStatus === tab.key ? '1px solid #2563eb' : '1px solid #cbd5e1',
                backgroundColor: filterStatus === tab.key ? '#eff6ff' : '#ffffff',
                color: filterStatus === tab.key ? '#2563eb' : '#475569',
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

      {/* Bảng danh sách bài nộp */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{
          padding: '16px 22px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h2 style={{ fontSize: '16.5px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
            Danh sách bài nộp ({filteredSubmissions.length})
          </h2>
          <button
            type="button"
            onClick={loadSubmissions}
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

        {loading ? (
          <div style={{ padding: '48px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div className="spinner"></div>
            <span style={{ color: '#64748b', fontSize: '14px' }}>Đang tải danh sách bài nộp...</span>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center', color: '#64748b' }}>
            <div style={{ fontSize: '36px', marginBottom: '10px' }}>📭</div>
            <p style={{ margin: 0 }}>Chưa có bài nộp nào phù hợp.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '12px 18px', fontWeight: '600' }}>Sinh viên</th>
                  <th style={{ padding: '12px 18px', fontWeight: '600' }}>Bài tập & Khóa học</th>
                  <th style={{ padding: '12px 18px', fontWeight: '600' }}>Nội dung / File nộp</th>
                  <th style={{ padding: '12px 18px', fontWeight: '600' }}>Thời gian nộp</th>
                  <th style={{ padding: '12px 18px', fontWeight: '600' }}>Điểm số</th>
                  <th style={{ padding: '12px 18px', fontWeight: '600', textAlign: 'center' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map((sub) => (
                  <tr key={sub.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontWeight: '600', color: '#1e293b' }}>{sub.student_name}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{sub.student_email}</div>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontWeight: '600', color: '#0f172a' }}>{sub.assignment_title}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{sub.course_title}</div>
                    </td>
                    <td style={{ padding: '14px 18px', maxWidth: '240px' }}>
                      {sub.file_name && (
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          backgroundColor: '#f1f5f9',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          color: '#334155',
                          fontWeight: '500',
                          fontSize: '12px',
                          marginBottom: sub.selected_answer ? '4px' : 0
                        }}>
                          📦 {sub.file_name}
                        </div>
                      )}
                      {sub.selected_answer && (
                        <div style={{ fontSize: '12.5px', color: '#475569' }}>{sub.selected_answer}</div>
                      )}
                      {!sub.file_name && !sub.selected_answer && (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Không có nội dung</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ marginBottom: '4px' }}>{formatDateTime(sub.submitted_at)}</div>
                      <StatusBadge
                        type={sub.submit_status}
                        label={sub.submit_status === 'ON_TIME' ? 'Đúng hạn' : sub.submit_status === 'LATE' ? 'Nộp muộn' : 'Đã nộp'}
                      />
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      {sub.score !== null && sub.score !== undefined ? (
                        <div>
                          <span style={{ fontSize: '16px', fontWeight: '700', color: '#059669' }}>
                            {sub.score}
                          </span>
                          <span style={{ fontSize: '12px', color: '#64748b' }}> / {sub.max_score || 10}</span>
                        </div>
                      ) : (
                        <StatusBadge type="PENDING" label="Chưa chấm" />
                      )}
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => openGradeModal(sub)}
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
                        {sub.score !== null ? 'Sửa điểm' : 'Chấm điểm'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Chấm điểm */}
      {selectedSub && (
        <div
          style={{
            position: 'fixed', inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
          }}
          onClick={() => setSelectedSub(null)}
        >
          <div
            style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '24px', width: '100%', maxWidth: '500px', boxShadow: '0 20px 35px rgba(15,23,42,0.2)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '14px', color: '#1e293b' }}>
              Chấm điểm bài nộp
            </h3>

            <div style={{ backgroundColor: '#f8fafc', padding: '12px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px', lineHeight: 1.55 }}>
              <div><strong>Sinh viên:</strong> {selectedSub.student_name} ({selectedSub.student_email})</div>
              <div><strong>Bài tập:</strong> {selectedSub.assignment_title}</div>
              {selectedSub.file_name && <div><strong>File đính kèm:</strong> 📦 {selectedSub.file_name}</div>}
              {selectedSub.selected_answer && <div><strong>Ghi chú sinh viên:</strong> {selectedSub.selected_answer}</div>}
            </div>

            <form onSubmit={handleSaveGrade} noValidate>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>
                  Điểm số (0 – {selectedSub.max_score || 10}) *
                </label>
                <input
                  type="number"
                  min="0"
                  max={selectedSub.max_score || 10}
                  step="0.25"
                  value={gradeScore}
                  onChange={(e) => setGradeScore(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '15px', fontWeight: '600' }}
                  autoFocus
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>
                  Nhận xét của Giảng viên
                </label>
                <textarea
                  rows="4"
                  placeholder="Nhận xét ưu điểm, những điểm cần cải thiện..."
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13.5px', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setSelectedSub(null)}
                  style={{ padding: '9px 16px', border: '1px solid #cbd5e1', borderRadius: '8px', backgroundColor: '#f8fafc', color: '#475569', fontWeight: '600', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '9px 18px', border: 'none', borderRadius: '8px', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? 'Đang lưu...' : 'Lưu điểm & Nhận xét'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
