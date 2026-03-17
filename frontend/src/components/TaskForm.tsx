import { useState } from 'react';
import { User } from '../types';

interface Props {
  onSubmit: (title: string, desc: string, priority: string, due?: string, assignTo?: number) => void;
  partner: User | null;
  onCancel: () => void;
}

export default function TaskForm({ onSubmit, partner, onCancel }: Props) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [priority, setPriority] = useState('medium');
  const [due, setDue] = useState('');
  const [assignTo, setAssignTo] = useState<number | undefined>();
  const me = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <div className="task-form">
      <h3>New Task</h3>
      <div className="form-row">
        <input placeholder="Task title" value={title} onChange={e => setTitle(e.target.value)} className="input-title" />
      </div>
      <div className="form-row">
        <textarea placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} rows={2} />
      </div>
      <div className="form-row form-row-inline">
        <select value={priority} onChange={e => setPriority(e.target.value)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <input type="datetime-local" value={due} onChange={e => setDue(e.target.value)} />
        <select value={assignTo || ''} onChange={e => setAssignTo(e.target.value ? Number(e.target.value) : undefined)}>
          <option value="">Unassigned</option>
          <option value={me.id}>{me.name} (me)</option>
          {partner && <option value={partner.id}>{partner.name}</option>}
        </select>
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" onClick={() => { if(title) onSubmit(title, desc, priority, due, assignTo); }}>Create</button>
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
