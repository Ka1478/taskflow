import { Board, Task, CountStatResponse, PriorityFilterResponse, Priority } from '../types';

const API_BASE = '/api';

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorMessage = 'An unexpected server error occurred.';
    try {
      const errorData = await response.json();
      if (errorData && errorData.error) {
        errorMessage = errorData.error;
      }
    } catch {
      errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    }
    throw new Error(errorMessage);
  }
  return response.json();
}

export const api = {
  // Fetch full board with columns and tasks
  getBoard: async (boardId: number = 1): Promise<Board> => {
    const res = await fetch(`${API_BASE}/boards/${boardId}`);
    return handleResponse<Board>(res);
  },

  // Create new task
  createTask: async (data: { column_id: number; title: string; description?: string; priority?: Priority }): Promise<Task> => {
    const res = await fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<Task>(res);
  },

  // Edit existing task
  updateTask: async (taskId: number, data: { title?: string; description?: string; priority?: Priority; column_id?: number }): Promise<Task> => {
    const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<Task>(res);
  },

  // Move task to target column and position
  moveTask: async (taskId: number, target_column_id: number, new_position: number = 0): Promise<{ message: string; task: Task }> => {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/move`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target_column_id, new_position }),
    });
    return handleResponse<{ message: string; task: Task }>(res);
  },

  // Delete task
  deleteTask: async (taskId: number): Promise<{ message: string; id: number }> => {
    const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
      method: 'DELETE',
    });
    return handleResponse<{ message: string; id: number }>(res);
  },

  // SQL Query 1 endpoint: Task count per column
  getColumnTaskCounts: async (boardId: number = 1): Promise<CountStatResponse> => {
    const res = await fetch(`${API_BASE}/boards/${boardId}/stats/counts`);
    return handleResponse<CountStatResponse>(res);
  },

  // SQL Query 2 endpoint: Filter tasks by priority
  getTasksByPriority: async (boardId: number = 1, priority: Priority): Promise<PriorityFilterResponse> => {
    const res = await fetch(`${API_BASE}/boards/${boardId}/tasks/filter?priority=${priority}`);
    return handleResponse<PriorityFilterResponse>(res);
  },
};
