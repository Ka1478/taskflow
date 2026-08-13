import { Router, Request, Response } from 'express';
import { db, Task, Column } from '../db/database';

const router = Router();

// POST /api/tasks - Create a new task
router.post('/', (req: Request, res: Response): void => {
  const { column_id, title, description, priority } = req.body;

  // Enforce required column_id
  if (!column_id || isNaN(Number(column_id))) {
    res.status(400).json({ error: 'Valid column_id is required.' });
    return;
  }

  // Validate column existence
  const column = db.prepare('SELECT * FROM columns WHERE id = ?').get(column_id) as Column | undefined;
  if (!column) {
    res.status(404).json({ error: 'Target column does not exist.' });
    return;
  }

  // Strict title validation: must be string, not empty, not whitespace only
  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    res.status(400).json({ error: 'Task title is required and cannot be empty.' });
    return;
  }

  const cleanTitle = title.trim();
  const cleanDescription = description && typeof description === 'string' ? description.trim() : null;
  const taskPriority = ['Low', 'Medium', 'High'].includes(priority) ? priority : 'Medium';

  // Get max position in column
  const posResult = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS nextPos FROM tasks WHERE column_id = ?').get(column_id) as { nextPos: number };
  const newPosition = posResult ? posResult.nextPos : 0;

  try {
    const stmt = db.prepare(`
      INSERT INTO tasks (column_id, title, description, priority, position)
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(column_id, cleanTitle, cleanDescription, taskPriority, newPosition);

    const newTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid) as Task;
    res.status(201).json(newTask);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create task in database.', details: err.message });
  }
});

// PATCH /api/tasks/:id - Edit an existing task (title, description, priority, column_id)
router.patch('/:id', (req: Request, res: Response): void => {
  const taskId = Number(req.params.id);
  const existingTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task | undefined;

  if (!existingTask) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  const { title, description, priority, column_id } = req.body;

  // Title validation if provided
  let newTitle = existingTask.title;
  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length === 0) {
      res.status(400).json({ error: 'Task title cannot be empty.' });
      return;
    }
    newTitle = title.trim();
  }

  let newDescription = existingTask.description;
  if (description !== undefined) {
    newDescription = typeof description === 'string' ? description.trim() : null;
  }

  let newPriority = existingTask.priority;
  if (priority !== undefined) {
    if (!['Low', 'Medium', 'High'].includes(priority)) {
      res.status(400).json({ error: 'Priority must be Low, Medium, or High.' });
      return;
    }
    newPriority = priority;
  }

  let newColumnId = existingTask.column_id;
  if (column_id !== undefined && column_id !== existingTask.column_id) {
    const targetCol = db.prepare('SELECT * FROM columns WHERE id = ?').get(column_id) as Column | undefined;
    if (!targetCol) {
      res.status(400).json({ error: 'Invalid column_id provided.' });
      return;
    }
    newColumnId = Number(column_id);
  }

  try {
    const stmt = db.prepare(`
      UPDATE tasks 
      SET title = ?, description = ?, priority = ?, column_id = ?
      WHERE id = ?
    `);
    stmt.run(newTitle, newDescription, newPriority, newColumnId, taskId);

    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task;
    res.json(updatedTask);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update task.', details: err.message });
  }
});

// PATCH /api/tasks/:id/move - Move task to another column / position
router.patch('/:id/move', (req: Request, res: Response): void => {
  const taskId = Number(req.params.id);
  const existingTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task | undefined;

  if (!existingTask) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  const { target_column_id, new_position } = req.body;

  if (!target_column_id || isNaN(Number(target_column_id))) {
    res.status(400).json({ error: 'Valid target_column_id is required.' });
    return;
  }

  const targetColumn = db.prepare('SELECT * FROM columns WHERE id = ?').get(target_column_id) as Column | undefined;
  if (!targetColumn) {
    res.status(404).json({ error: 'Target column does not exist.' });
    return;
  }

  const targetColId = Number(target_column_id);
  const targetPos = typeof new_position === 'number' && new_position >= 0 ? new_position : 0;

  try {
    // Perform column update transactionally
    const transaction = db.transaction(() => {
      // Update target column ID and position
      db.prepare('UPDATE tasks SET column_id = ?, position = ? WHERE id = ?')
        .run(targetColId, targetPos, taskId);

      // Re-index position values in destination column for clean ordering
      const destTasks = db.prepare('SELECT id FROM tasks WHERE column_id = ? ORDER BY position ASC, id ASC').all(targetColId) as Array<{ id: number }>;
      destTasks.forEach((t, idx) => {
        db.prepare('UPDATE tasks SET position = ? WHERE id = ?').run(idx, t.id);
      });
    });

    transaction();

    const movedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task;
    res.json({
      message: 'Task moved successfully',
      task: movedTask
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to move task.', details: err.message });
  }
});

// DELETE /api/tasks/:id - Delete a task
router.delete('/:id', (req: Request, res: Response): void => {
  const taskId = Number(req.params.id);
  const existingTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as Task | undefined;

  if (!existingTask) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  try {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
    res.json({ message: 'Task deleted successfully', id: taskId });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete task.', details: err.message });
  }
});

export default router;
