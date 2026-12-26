import React from 'react';
import { formatDate } from '../utils/formatters';

/**
 * Hộp thoại hiển thị & in Chứng chỉ hoàn thành khóa học (khi đạt 100%)
 */
export default function CertificateModal({ certificate, onClose }) {
  if (!certificate) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1600,
        padding: '16px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '780px',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.25)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Vùng in chứng chỉ */}
        <div
          className="certificate-print-area"
          style={{
            border: '8px double #1d4ed8',
            borderRadius: '12px',
            padding: '44px 36px',
            textAlign: 'center',
            background: 'linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)',
            position: 'relative'
          }}
        >
          <div style={{ fontSize: '42px', marginBottom: '10px' }}>🎓</div>
          <div style={{ fontSize: '13px', fontWeight: '700', letterSpacing: '3px', color: '#2563eb', textTransform: 'uppercase', marginBottom: '12px' }}>
            Hệ thống Mini LMS
          </div>
          <h2 style={{ fontSize: '30px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px 0', letterSpacing: '0.5px' }}>
            CHỨNG CHỈ HOÀN THÀNH
          </h2>
          <p style={{ fontSize: '14.5px', color: '#64748b', margin: '0 0 24px 0' }}>
            Chứng nhận học viên dưới đây đã hoàn thành 100% nội dung khóa học
          </p>

          <div style={{
            fontSize: '28px',
            fontWeight: '700',
            color: '#1e3a8a',
            padding: '8px 24px',
            display: 'inline-block',
            borderBottom: '2px solid #93c5fd',
            marginBottom: '18px'
          }}>
            {certificate.student_name}
          </div>

          <div style={{ fontSize: '14px', color: '#475569', marginBottom: '10px' }}>
            Đã hoàn thành xuất sắc khóa học
          </div>

          <div style={{ fontSize: '21px', fontWeight: '700', color: '#0f172a', marginBottom: '26px', lineHeight: 1.35 }}>
            “{certificate.course_title}”
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '16px',
            marginTop: '24px',
            paddingTop: '20px',
            borderTop: '1px solid #cbd5e1',
            fontSize: '13px',
            color: '#334155'
          }}>
            <div>
              <div style={{ color: '#64748b', fontSize: '12px', marginBottom: '4px' }}>Ngày hoàn thành</div>
              <strong style={{ fontSize: '14px', color: '#0f172a' }}>{formatDate(certificate.completed_at)}</strong>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '12px', marginBottom: '4px' }}>Giảng viên phụ trách</div>
              <strong style={{ fontSize: '14px', color: '#0f172a' }}>{certificate.instructor_name}</strong>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '12px', marginBottom: '4px' }}>Mã chứng chỉ</div>
              <strong style={{ fontSize: '13.5px', color: '#2563eb' }}>{certificate.certificate_code}</strong>
            </div>
          </div>

          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '18px' }}>
            Tiến độ hoàn thành: <strong>{certificate.completed_lessons}/{certificate.total_lessons} bài giảng (100%)</strong>
          </div>
        </div>

        {/* Nút thao tác */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '9px 18px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              backgroundColor: '#f8fafc',
              color: '#475569',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handlePrint}
            style={{
              padding: '9px 20px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            🖨️ In chứng chỉ / Lưu PDF
          </button>
        </div>
      </div>
    </div>
  );
}
