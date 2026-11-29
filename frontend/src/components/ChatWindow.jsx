import React from 'react';
import MessageBubble from './MessageBubble';

export default function ChatWindow({ messages = [] }) {
  return (
    <div className="chat-window" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {messages.map((msg, i) => (
        <MessageBubble key={i} message={msg} />
      ))}
    </div>
  );
}
