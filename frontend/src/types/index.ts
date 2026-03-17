export interface User {
  id: number;
  email: string;
  name: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type ReminderMethod = 'sms' | 'email' | 'both';

export interface Task {
  id: number;
  title: string;
  description?: string;
  assigned_to_id?: number;
  created_by_id: number;
  due_date?: string;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  creator?: User;
  assignee?: User;
}

export interface Comment {
  id: number;
  task_id: number;
  user_id: number;
  content: string;
  created_at: string;
  user?: User;
}

export interface Reminder {
  id: number;
  task_id: number;
  remind_at: string;
  method: ReminderMethod;
  sent: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}
