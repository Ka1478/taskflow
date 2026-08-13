import React from 'react';
import { AlertCircle, CheckCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'error' | 'success';
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
        >
          {toast.type === 'error' ? (
            <AlertCircle size={18} style={{ color: '#fb7185' }} />
          ) : (
            <CheckCircle size={18} style={{ color: '#34d399' }} />
          )}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            className="btn-icon"
            onClick={() => onDismiss(toast.id)}
            style={{ padding: '0.1rem' }}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};
