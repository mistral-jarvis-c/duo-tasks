import { useState } from 'react';
import { Task, User } from '../types';
import CommentSection from './CommentSection';

interface Props {
  task: Task; me: User; partner: User | null;
  onStatusChange: (id: number, status: string) => void;
  onDelete: (id: number) => void;
  onAssign: (taskId: number, userId: number) => void;
  onSelect: (task: Task | null) => void;
  isSelected: boolean;
}

const priorityColors: Record<string, string> = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };
const statusLabels: Record<string, string> = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };

export default function TaskCard({ task, me, partner, onStatusChange, onDelete, onAssign, onSelect, isSelected }: Props) {
  const [showActions, setShowActions] = useState(false);

  return (
    <div className={`task-card ${task.status} ${isSelected ? 'selected' : ''}`} onClick={() => onSelect(isSelected ? null : task)}>
      <div className="task-header">
        <span className="priority-dot" style={{ background: priorityColors[task.priority] }} />
        <h3 className={task.status === 'done' ? 'done-title' : ''}>{task.title}</h3>
        <span className={`status-badge ${task.status}`}>{statusLabels[task.status]}</span>
      </div>
      {task.description && <p className="task-desc">{task.description}</p>}
      <div className="task-meta">
        <span>By {task.creator?.name || 'Unknown'}</span>
        {task.assignee && <span> · Assigned to <strong>{task.assignee.id === me.id ? 'You' : task.assignee.name}</strong></span>}
        {task.due_date && <span> · Due {new Date(task.due_date).toLocaleDateString()}</span>}
      </div>
      {isSelected && (
        <div className="task-expanded" onClick={e => e.stopPropagation()}>
          <div className="task-actions">
            {task.status !== 'done' && <button className="btn btn-sm btn-success" onClick={() => onStatusChange(task.id, task.status === 'todo' ? 'in_progress' : 'done')}>
              {task.status === 'todo' ? 'Start' : 'Complete'}
            </button>}
            {task.status === 'done' && <button className="btn btn-sm btn-secondary" onClick={() => onStatusChange(task.id, 'todo')}>Reopen</button>}
            {partner && <button className="btn btn-sm btn-secondary" onClick={() => onAssign(task.id, task.assigned_to_id === me.id ? partner.id : me.id)}>
              Assign to {task.assigned_to_id === partner?.id ? 'Me' : partner.name}
            </button>}
            <button className="btn btn-sm btn-danger" onClick={() => onDelete(task.id)}>Delete</button>
          </div>
          <CommentSection taskId={task.id} />
        </div>
      )}
    </div>
  );
}
