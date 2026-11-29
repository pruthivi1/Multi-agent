import React from 'react';

export default function MessageBubble({ message }) {
  const isUser = message?.sender === 'user';
  return (
    <div
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        background: isUser ? 'var(--primary-gradient)' : '#F8FAFC',
        color: isUser ? '#FFFFFF' : '#1E293B',
        padding: '12px 16px',
        borderRadius: '14px',
        border: isUser ? 'none' : '1px solid #E2E8F0',
        maxWidth: '80%',
        fontSize: '13.5px',
      }}
    >
      <p>{message?.text || message}</p>
    </div>
  );
}
