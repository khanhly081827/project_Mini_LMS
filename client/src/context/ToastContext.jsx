import React, { createContext, useState, useCallback, useContext } from 'react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: { bg: '#059669', border: '#047857', icon: '✅' },
  error: { bg: '#dc2626', border: '#b91c1c', icon: '⚠️' },
  warning: { bg: '#d97706', border: '#b45309', icon: '⚡' },
  info: { bg: '#2563eb', border: '#1d4ed8', icon: 'ℹ️' }
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  const toast = {
    success: (msg, duration) => showToast(msg, 'success', duration),
    error: (msg, duration) => showToast(msg, 'error', duration || 4500),
    warning: (msg, duration) => showToast(msg, 'warning', duration || 4000),
    info: (msg, duration) => showToast(msg, 'info', duration)
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast Container */}
      <div
        className="no-print"
        style={{
          position: 'fixed',
          top: '76px',
          right: '20px',
          zIndex: 2000,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          maxWidth: '380px',
          width: 'calc(100vw - 40px)',
          pointerEvents: 'none'
        }}
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          return (
            <div
              key={item.id}
              style={{
                pointerEvents: 'auto',
                backgroundColor: style.bg,
                border: `1px solid ${style.border}`,
                color: '#ffffff',
                padding: '12px 14px',
                borderRadius: '10px',
                boxShadow: '0 8px 20px rgba(15, 23, 42, 0.18)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                fontSize: '13.5px',
                fontWeight: '500',
                lineHeight: 1.4,
                animation: 'toastSlideIn 0.2s ease-out'
              }}
              role="status"
            >
              <span style={{ flexShrink: 0 }}>{style.icon}</span>
              <span style={{ flex: 1 }}>{item.message}</span>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                aria-label="Đóng thông báo"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'rgba(255,255,255,0.85)',
                  cursor: 'pointer',
                  fontSize: '16px',
                  lineHeight: 1,
                  padding: '0 2px'
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast phải được sử dụng bên trong ToastProvider');
  }
  return ctx;
}
