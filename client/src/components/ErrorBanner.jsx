import React from 'react';
export default function ErrorBanner({ message, onClose, onRetry }) {
  if (!message) return null;
  return (
    <div className="error" role="alert">
      <span>{message}</span>
      {onRetry && <button onClick={() => { onClose(); onRetry(); }}>Retry</button>}
      <button onClick={onClose}>Dismiss</button>
    </div>
  );
}
