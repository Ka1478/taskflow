import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Database file path
const DB_PATH = process.env.NODE_ENV === 'test' 
  ? ':memory:' 
  : path.join(__dirname, '../../taskflow.db');

export const db = new Database(DB_PATH);

// Enable foreign key constraints
db.pragma('foreign_keys = ON');

export function initDatabase() {
  const schemaPath = path.join(__dirname, '../../../schema.sql');
  const seedPath = path.join(__dirname, '../../../seed.sql');

  if (fs.existsSync(schemaPath)) {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schemaSql);
  } else {
    // Fallback schema definition if file is moved
    db.exec(`
      CREATE TABLE IF NOT EXISTS boards (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS columns (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          board_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          position INTEGER NOT NULL DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          column_id INTEGER NOT NULL,
          title TEXT NOT NULL CHECK(length(trim(title)) > 0),
          description TEXT,
          priority TEXT NOT NULL CHECK(priority IN ('Low', 'Medium', 'High')) DEFAULT 'Medium',
          position INTEGER NOT NULL DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE
      );
    `);
  }

  // Seed data if board count is 0
  const boardCount = (db.prepare('SELECT COUNT(*) as count FROM boards').get() as { count: number }).count;
  if (boardCount === 0) {
    if (fs.existsSync(seedPath)) {
      const seedSql = fs.readFileSync(seedPath, 'utf8');
      db.exec(seedSql);
    } else {
      seedDefaultData();
    }
  }
}

export function seedDefaultData() {
  db.exec(`
    INSERT INTO boards (id, name) VALUES (1, 'Main Project Board');
    INSERT INTO columns (id, board_id, name, position) VALUES 
      (1, 1, 'To Do', 0),
      (2, 1, 'In Progress', 1),
      (3, 1, 'Done', 2);
    INSERT INTO tasks (id, column_id, title, description, priority, position) VALUES
      (1, 1, 'Design Database Schema', 'Draft SQL tables and FKs.', 'High', 0),
      (2, 1, 'Setup Express REST API', 'Configure Node.js backend.', 'High', 1),
      (3, 2, 'Build Kanban Board UI', 'Implement responsive layout with drag drop.', 'Medium', 0);
  `);
}

// Interfaces
export interface Board {
  id: number;
  name: string;
  created_at: string;
}

export interface Column {
  id: number;
  board_id: number;
  name: string;
  position: number;
  created_at: string;
  tasks?: Task[];
}

export interface Task {
  id: number;
  column_id: number;
  title: string;
  description: string | null;
  priority: 'Low' | 'Medium' | 'High';
  position: number;
  created_at: string;
}

// -------------------------------------------------------------
// EVALUATED SQL QUERIES (Requirement 2.5)
// -------------------------------------------------------------

/**
 * Required Query 1: Count of tasks per column on a board
 * Demonstrates SQL aggregation (COUNT, LEFT JOIN, GROUP BY)
 */
export function getTaskCountPerColumn(boardId: number): Array<{ column_id: number; column_name: string; task_count: number }> {
  const query = `
    SELECT 
      c.id AS column_id, 
      c.name AS column_name, 
      COUNT(t.id) AS task_count
    FROM columns c
    LEFT JOIN tasks t ON c.id = t.column_id
    WHERE c.board_id = ?
    GROUP BY c.id, c.name, c.position
    ORDER BY c.position ASC
  `;
  return db.prepare(query).all(boardId) as Array<{ column_id: number; column_name: string; task_count: number }>;
}

/**
 * Required Query 2: Tasks with a given priority, newest first
 * Demonstrates SQL filtering with JOIN and sorting
 */
export function getTasksByPriority(boardId: number, priority: string): Array<Task & { column_name: string }> {
  const query = `
    SELECT 
      t.*, 
      c.name AS column_name
    FROM tasks t
    JOIN columns c ON t.column_id = c.id
    WHERE c.board_id = ? AND t.priority = ?
    ORDER BY t.created_at DESC
  `;
  return db.prepare(query).all(boardId, priority) as Array<Task & { column_name: string }>;
}

/**
 * Custom Query 3: Search tasks by title or description keyword
 */
export function searchTasksByTitle(boardId: number, searchKeyword: string): Array<Task & { column_name: string }> {
  const query = `
    SELECT 
      t.*, 
      c.name AS column_name
    FROM tasks t
    JOIN columns c ON t.column_id = c.id
    WHERE c.board_id = ? AND (t.title LIKE ? OR t.description LIKE ?)
    ORDER BY t.position ASC
  `;
  const pattern = `%${searchKeyword}%`;
  return db.prepare(query).all(boardId, pattern, pattern) as Array<Task & { column_name: string }>;
}
