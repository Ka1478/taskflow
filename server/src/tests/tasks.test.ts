import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { db, seedDefaultData, getTaskCountPerColumn, getTasksByPriority } from '../db/database';

describe('TaskFlow Backend API & Database Tests', () => {

  beforeEach(() => {
    // Reset database state before each test run
    db.exec('DELETE FROM tasks;');
    db.exec('DELETE FROM columns;');
    db.exec('DELETE FROM boards;');
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('boards', 'columns', 'tasks');");
    seedDefaultData();
  });

  // Test Requirement 1: Creating a task with no title fails (returns 400 Bad Request)
  it('Requirement 1: Creating a task with empty/no title fails with 400 status', async () => {
    // Case A: Missing title field
    const resNoTitle = await request(app)
      .post('/api/tasks')
      .send({
        column_id: 1,
        description: 'Testing task without title',
        priority: 'High'
      });

    expect(resNoTitle.status).toBe(400);
    expect(resNoTitle.body).toHaveProperty('error');
    expect(resNoTitle.body.error).toContain('title is required');

    // Case B: Blank/whitespace-only title
    const resBlankTitle = await request(app)
      .post('/api/tasks')
      .send({
        column_id: 1,
        title: '   ',
        description: 'Whitespace title',
        priority: 'Low'
      });

    expect(resBlankTitle.status).toBe(400);
    expect(resBlankTitle.body).toHaveProperty('error');
    expect(resBlankTitle.body.error).toContain('cannot be empty');
  });

  // Test Requirement 2: Moving a task updates its status/column correctly
  it('Requirement 2: Moving a task updates its column_id and position correctly', async () => {
    // Task 1 starts in Column 1 ('To Do')
    const initialTask = db.prepare('SELECT * FROM tasks WHERE id = 1').get() as any;
    expect(initialTask.column_id).toBe(1);

    // Move Task 1 to Column 2 ('In Progress')
    const resMove = await request(app)
      .patch('/api/tasks/1/move')
      .send({
        target_column_id: 2,
        new_position: 1
      });

    expect(resMove.status).toBe(200);
    expect(resMove.body).toHaveProperty('message', 'Task moved successfully');
    expect(resMove.body.task.column_id).toBe(2);

    // Verify change persisted in database
    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = 1').get() as any;
    expect(updatedTask.column_id).toBe(2);
  });

  // Test Requirement 3: Hits database layer directly and verifies raw SQL results against known seed data
  it('Requirement 3: Direct database layer queries return correct aggregated counts and priority filtered rows', () => {
    // Query 1: getTaskCountPerColumn directly from DB
    const counts = getTaskCountPerColumn(1);
    
    // Seed has 3 columns:
    // Column 1 ('To Do'): 2 tasks (ID 1, ID 2)
    // Column 2 ('In Progress'): 1 task (ID 3)
    // Column 3 ('Done'): 0 tasks
    expect(counts).toHaveLength(3);
    
    const toDoCol = counts.find(c => c.column_name === 'To Do');
    const inProgressCol = counts.find(c => c.column_name === 'In Progress');
    const doneCol = counts.find(c => c.column_name === 'Done');

    expect(toDoCol?.task_count).toBe(2);
    expect(inProgressCol?.task_count).toBe(1);
    expect(doneCol?.task_count).toBe(0);

    // Query 2: getTasksByPriority directly from DB for 'High' priority
    const highPriorityTasks = getTasksByPriority(1, 'High');
    
    // Seed contains 2 High priority tasks: 'Design Database Schema' and 'Setup Express REST API'
    expect(highPriorityTasks.length).toBe(2);
    expect(highPriorityTasks.every(t => t.priority === 'High')).toBe(true);
    expect(highPriorityTasks.map(t => t.title)).toContain('Design Database Schema');
    expect(highPriorityTasks.map(t => t.title)).toContain('Setup Express REST API');
  });

  // Additional CRUD Test: Create, Edit, Delete cycle
  it('Handles full lifecycle: creating, editing, and deleting a task', async () => {
    // Create
    const createRes = await request(app)
      .post('/api/tasks')
      .send({
        column_id: 1,
        title: 'New Dynamic Task',
        description: 'Lifecycle test task',
        priority: 'Medium'
      });

    expect(createRes.status).toBe(201);
    const createdId = createRes.body.id;

    // Edit
    const editRes = await request(app)
      .patch(`/api/tasks/${createdId}`)
      .send({
        title: 'Updated Dynamic Task',
        priority: 'High'
      });

    expect(editRes.status).toBe(200);
    expect(editRes.body.title).toBe('Updated Dynamic Task');
    expect(editRes.body.priority).toBe('High');

    // Delete
    const deleteRes = await request(app)
      .delete(`/api/tasks/${createdId}`);

    expect(deleteRes.status).toBe(200);

    // Verify deletion in DB
    const deletedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(createdId);
    expect(deletedTask).toBeUndefined();
  });
});
