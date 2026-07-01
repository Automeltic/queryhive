import { useState, useRef, useEffect } from 'react';

interface UserPresence {
  userId: string;
  name: string;
  email: string;
  cursor?: {
    queryId: string;
    position: { lineNumber: number; column: number };
  };
}

interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp?: string;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  users: UserPresence[];
  onSendMessage: (content: string) => void;
}

export default function ChatPanel({ messages, users, onSendMessage }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <h3>Chat</h3>
        <div className="user-presence">
          <div className="user-avatar" style={{ width: '20px', height: '20px', fontSize: '10px' }}>
            {users.length}
          </div>
          <span>online</span>
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '40px 20px',
            color: 'var(--text-muted)',
            fontSize: '13px',
          }}>
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="chat-message">
              <div className="chat-message-header">
                <span className="chat-message-author">{message.userName}</span>
                {message.timestamp && (
                  <span className="chat-message-time">{formatTime(message.timestamp)}</span>
                )}
              </div>
              <div className="chat-message-content">{message.content}</div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
        />
        <button type="submit" className="btn btn-primary" style={{ padding: '10px 16px' }}>
          Send
        </button>
      </form>
    </div>
  );
}
