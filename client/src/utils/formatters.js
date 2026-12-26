/**
 * Định dạng ngày giờ chuẩn hiển thị tiếng Việt (DD/MM/YYYY HH:mm)
 */
export function formatDateTime(dateString) {
  if (!dateString) return 'Chưa xác định';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

/**
 * Định dạng ngày chuẩn Việt Nam (DD/MM/YYYY)
 */
export function formatDate(dateString) {
  if (!dateString) return 'Chưa xác định';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
}

/**
 * Chuyển ngày giờ sang giá trị cho input type="datetime-local"
 */
export function toDateTimeLocal(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Định dạng dung lượng file (B, KB, MB)
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Chuyển đổi link YouTube (watch?v=, youtu.be/, shorts/, embed/) sang URL embed cho thẻ iframe
 */
export function toYouTubeEmbedUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Đã là embed URL
  if (trimmed.includes('youtube.com/embed/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace('www.', '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const videoId = parsed.searchParams.get('v');
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const shortId = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        if (shortId) return `https://www.youtube.com/embed/${shortId}`;
      }
    }

    if (host === 'youtu.be') {
      const shortId = parsed.pathname.replace('/', '').split('/')[0];
      if (shortId) {
        return `https://www.youtube.com/embed/${shortId}`;
      }
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

export const ALLOWED_SUBMISSION_EXTENSIONS = ['.zip', '.rar', '.pdf', '.docx', '.txt'];
export const MAX_SUBMISSION_SIZE_BYTES = 20 * 1024 * 1024; // 20MB

export function isValidSubmissionFileName(fileName) {
  if (!fileName || typeof fileName !== 'string') return false;
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot === -1) return false;
  const ext = fileName.slice(lastDot).toLowerCase();
  return ALLOWED_SUBMISSION_EXTENSIONS.includes(ext);
}
