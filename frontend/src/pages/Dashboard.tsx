import { useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { Task, User } from '../types';
import { useWebSocket } from '../hooks/useWebSocket';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';

export default function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [partner, setPartner] = useState<User | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const me = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await api.get<Task[]>('/tasks');
      setTasks(data);
    } catch {}
  }, []);

  const fetchPartner = useCallback(async () => {
    try {
      const { data } = await api.get<User>('/auth/partner');
      setPartner(data);
    } catch {}
  }, []);

  useEffect(() => { fetchTasks(); fetchPartner(); }, [fetchTasks, fetchPartner]);

  useWebSocket(useCallback((msg: any) => {
    if (['task_created','task_updated','task_deleted','task_assigned','comment_added'].includes(msg.type)) fetchTasks();
  }, [fetchTasks]));

  const filtered = tasks.filter(t => {
    if (filter === 'mine') return t.assigned_to_id === me.id;
    if (filter === 'partner') return t.assigned_to_id === partner?.id;
    if (filter === 'todo') return t.status === 'todo';
    if (filter === 'done') return t.status === 'done';
    return true;
  });

  const handleCreate = async (title: string, desc: string, priority: string, due?: string, assignTo?: number) => {
    await api.post('/tasks', { title, description: desc, priority, due_date: due || null, assigned_to_id: assignTo || null });
    setShowForm(false);
    fetchTasks();
  };

  const handleStatusChange = async (taskId: number, status: string) => {
    await api.put(`/tasks/${taskId}`, { status });
    fetchTasks();
  };

  const handleDelete = async (taskId: number) => {
    if (confirm('Delete this task?')) { await api.delete(`/tasks/${taskId}`); fetchTasks(); }
  };

  const handleAssign = async (taskId: number, userId: number) => {
    await api.post(`/tasks/${taskId}/assign?assigned_to_id=${userId}`);
    fetchTasks();
  };

  const stats = {
    total: tasks.length,
    todo: tasks.filter(t => t.status === 'todo').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    done: tasks.filter(t => t.status === 'done').length,
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="stats">
          <div className="stat"><span className="stat-num">{stats.total}</span><span className="stat-label">Total</span></div>
          <div className="stat"><span className="stat-num">{stats.todo}</span><span className="stat-label">To Do</span></div>
          <div className="stat"><span className="stat-num">{stats.inProgress}</span><span className="stat-label">In Progress</span></div>
          <div className="stat"><span className="stat-num">{stats.done}</span><span className="stat-label">Done</span></div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>+ New Task</button>
      </div>

      {showForm && <TaskForm onSubmit={handleCreate} partner={partner} onCancel={() => setShowForm(false)} />}

      <div className="filters">
        {['all','mine','partner','todo','done'].map(f => (
          <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : f === 'mine' ? 'My Tasks' : f === 'partner' ? (partner?.name || 'Partner') : f === 'todo' ? 'To Do' : 'Done'}
          </button>
        ))}
      </div>

      <div className="task-list">
        {filtered.length === 0 && <p className="empty">No tasks yet. Create one!</p>}
        {filtered.map(task => (
          <TaskCard key={task.id} task={task} me={me} partner={partner}
            onStatusChange={handleStatusChange} onDelete={handleDelete}
            onAssign={handleAssign} onSelect={setSelectedTask}
            isSelected={selectedTask?.id === task.id} />
        ))}
      </div>
    </div>
  );
}
