import { Router, Request, Response } from 'express';
import { db, getTaskCountPerColumn, getTasksByPriority, searchTasksByTitle, Board, Column, Task } from '../db/database';

const router = Router();

// GET /api/boards/:id - Get board with columns and tasks
router.get('/:id', (req: Request, res: Response): void => {
  const boardId = Number(req.params.id);
  const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(boardId) as Board | undefined;

  if (!board) {
    res.status(404).json({ error: 'Board not found' });
    return;
  }

  const columns = db.prepare('SELECT * FROM columns WHERE board_id = ? ORDER BY position ASC').all(boardId) as Column[];

  const columnsWithTasks = columns.map(col => {
    const tasks = db.prepare('SELECT * FROM tasks WHERE column_id = ? ORDER BY position ASC, created_at DESC').all(col.id) as Task[];
    return {
      ...col,
      tasks
    };
  });

  res.json({
    ...board,
    columns: columnsWithTasks
  });
});

// GET /api/boards/:id/stats/counts - Non-trivial DB Query 1: Task count per column
router.get('/:id/stats/counts', (req: Request, res: Response): void => {
  const boardId = Number(req.params.id);
  const counts = getTaskCountPerColumn(boardId);
  res.json({
    board_id: boardId,
    query: "SELECT c.id, c.name, COUNT(t.id) FROM columns c LEFT JOIN tasks t ON c.id = t.column_id WHERE c.board_id = ? GROUP BY c.id ORDER BY c.position ASC",
    data: counts
  });
});

// GET /api/boards/:id/tasks/filter - Non-trivial DB Query 2: Tasks by priority (newest first)
router.get('/:id/tasks/filter', (req: Request, res: Response): void => {
  const boardId = Number(req.params.id);
  const priority = String(req.query.priority || 'High');
  
  if (!['Low', 'Medium', 'High'].includes(priority)) {
    res.status(400).json({ error: 'Invalid priority. Must be Low, Medium, or High.' });
    return;
  }

  const tasks = getTasksByPriority(boardId, priority);
  res.json({
    board_id: boardId,
    priority,
    query: "SELECT t.*, c.name FROM tasks t JOIN columns c ON t.column_id = c.id WHERE c.board_id = ? AND t.priority = ? ORDER BY t.created_at DESC",
    data: tasks
  });
});

// GET /api/boards/:id/tasks/search - Custom DB Search Query
router.get('/:id/tasks/search', (req: Request, res: Response): void => {
  const boardId = Number(req.params.id);
  const q = String(req.query.q || '').trim();

  if (!q) {
    res.status(400).json({ error: 'Search query string (q) is required.' });
    return;
  }

  const tasks = searchTasksByTitle(boardId, q);
  res.json({
    board_id: boardId,
    search: q,
    data: tasks
  });
});

export default router;
