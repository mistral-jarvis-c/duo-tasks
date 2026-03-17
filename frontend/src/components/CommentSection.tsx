import { useState, useEffect } from 'react';
import api from '../api/client';
import { Comment } from '../types';

export default function CommentSection({ taskId }: { taskId: number }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    api.get<Comment[]>(`/tasks/${taskId}/comments`).then(r => setComments(r.data)).catch(() => {});
  }, [taskId]);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    await api.post(`/tasks/${taskId}/comments`, { content: text });
    setText('');
    const { data } = await api.get<Comment[]>(`/tasks/${taskId}/comments`);
    setComments(data);
  };

  return (
    <div className="comments">
      <h4>Comments</h4>
      {comments.length === 0 && <p className="empty-sm">No comments yet</p>}
      {comments.map(c => (
        <div key={c.id} className="comment">
          <strong>{c.user?.name || 'User'}</strong>
          <span className="comment-time">{new Date(c.created_at).toLocaleString()}</span>
          <p>{c.content}</p>
        </div>
      ))}
      <div className="comment-form">
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..." onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
        <button className="btn btn-sm btn-primary" onClick={handleSubmit}>Send</button>
      </div>
    </div>
  );
}
