-- TaskFlow Seed Data

-- Clear existing data if needed (for fresh seed run)
DELETE FROM tasks;
DELETE FROM columns;
DELETE FROM boards;

-- Reset SQLite autoincrement sequences
DELETE FROM sqlite_sequence WHERE name IN ('boards', 'columns', 'tasks');

-- Insert Default Board
INSERT INTO boards (id, name) VALUES (1, 'Main Project Board');

-- Insert Standard Kanban Columns
INSERT INTO columns (id, board_id, name, position) VALUES 
(1, 1, 'To Do', 0),
(2, 1, 'In Progress', 1),
(3, 1, 'Done', 2);

-- Insert Initial Tasks across columns with various priorities
INSERT INTO tasks (id, column_id, title, description, priority, position, created_at) VALUES
(1, 1, 'Design Database Schema', 'Draft SQL tables, foreign keys, and indexes for Board, Column, and Task models.', 'High', 0, datetime('now', '-3 days')),
(2, 1, 'Setup Express REST API', 'Configure Node.js TypeScript backend with SQLite connection and route handlers.', 'High', 1, datetime('now', '-2 days')),
(3, 1, 'Implement Title Search', 'Add client-side live search filtering by task title.', 'Low', 2, datetime('now', '-1 day')),
(4, 2, 'Build Drag and Drop UI', 'Implement smooth drag and drop card reordering with HTML5 drag events.', 'Medium', 0, datetime('now', '-4 hours')),
(5, 2, 'Write Vitest Test Suite', 'Cover empty title validation, card movement, and direct database queries.', 'High', 1, datetime('now', '-2 hours')),
(6, 3, 'Create Project Readme', 'Write clear setup instructions, design trade-offs, and evaluation answers.', 'Medium', 0, datetime('now', '-1 hour'));
