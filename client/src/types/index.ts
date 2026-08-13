export type Priority = 'Low' | 'Medium' | 'High';

export interface Task {
  id: number;
  column_id: number;
  title: string;
  description: string | null;
  priority: Priority;
  position: number;
  created_at: string;
}

export interface Column {
  id: number;
  board_id: number;
  name: string;
  position: number;
  created_at: string;
  tasks: Task[];
}

export interface Board {
  id: number;
  name: string;
  created_at: string;
  columns: Column[];
}

export interface TaskCountStat {
  column_id: number;
  column_name: string;
  task_count: number;
}

export interface PriorityFilterResponse {
  board_id: number;
  priority: Priority;
  query: string;
  data: Array<Task & { column_name: string }>;
}

export interface CountStatResponse {
  board_id: number;
  query: string;
  data: TaskCountStat[];
}
