# TaskFlow — Full-Stack Task Board

TaskFlow is a lightweight, responsive Trello-style kanban task board built with **React (TypeScript)**, **Node.js (Express)**, **SQLite (`better-sqlite3`)**, and **Vitest**.

![TaskFlow Kanban Board](https://raw.githubusercontent.com/placeholder/taskflow-preview.png)

---

## 🚀 Quick Setup Instructions (Fresh Clone)

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Step 1: Install Dependencies
From the repository root directory, run:
```bash
npm install
```
*(This automatically triggers `postinstall` to install dependencies in both `./server` and `./client`)*.

---

### Step 2: Run Backend Tests
Run the Vitest integration test suite (covering empty title validation, card movement, and direct database queries):
```bash
npm test
```

---

### Step 3: Start Development Servers
Start both the Express backend API (`http://localhost:3001`) and Vite frontend dev server (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

Open your browser and visit: **[http://localhost:5173](http://localhost:5173)**

---

## 🐳 Optional Docker Setup

If you prefer using Docker and Docker Compose:
```bash
docker-compose up --build
```
Access the application at **[http://localhost:5173](http://localhost:5173)**.

---

## 🗄️ Database Architecture & Schema (`schema.sql`)

The database is built on **SQLite** using `better-sqlite3` with strict foreign key constraints enabled (`PRAGMA foreign_keys = ON;`).

### Relational Schema Diagram
```
+------------------+         +------------------+         +------------------+
|      boards      |         |     columns      |         |      tasks       |
+------------------+         +------------------+         +------------------+
| id (PK)          | <---+   | id (PK)          | <---+   | id (PK)          |
| name (NOT NULL)  |     |-- | board_id (FK)    |     |-- | column_id (FK)   |
| created_at       |         | name (NOT NULL)  |         | title (NOT NULL) |
+------------------+         | position         |         | description      |
                             | created_at       |         | priority (CHECK) |
                             +------------------+         | position         |
                                                          | created_at       |
                                                          +------------------+
```

### Schema DDL (`schema.sql`)
```sql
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
```

---

## 📊 Evaluated SQL Queries (Requirement 2.5)

Rather than fetching raw records and filtering in application memory, TaskFlow executes raw, aggregated SQL queries directly on the database engine. You can inspect live query results directly in the UI by clicking the **"SQL Insights"** button in the header.

### Query 1: Count of Tasks Per Column
```sql
SELECT 
  c.id AS column_id, 
  c.name AS column_name, 
  COUNT(t.id) AS task_count
FROM columns c
LEFT JOIN tasks t ON c.id = t.column_id
WHERE c.board_id = ?
GROUP BY c.id, c.name, c.position
ORDER BY c.position ASC;
```

### Query 2: Filtered Tasks by Priority (Newest First)
```sql
SELECT 
  t.*, 
  c.name AS column_name
FROM tasks t
JOIN columns c ON t.column_id = c.id
WHERE c.board_id = ? AND t.priority = ?
ORDER BY t.created_at DESC;
```

---

## 🧪 Automated Testing Suite (`server/src/tests/tasks.test.ts`)

Run tests with `npm test`.

The test suite covers:
1. **Empty Title Rejection**: Ensures creating tasks with missing, empty, or whitespace-only titles fails with `400 Bad Request` and structured JSON error message.
2. **Task Movement Persistence**: Verifies `PATCH /api/tasks/:id/move` updates `column_id` and position transactionally in SQLite.
3. **Direct Database Layer Testing**: Executes `getTaskCountPerColumn` and `getTasksByPriority` directly against SQLite seed data and asserts exact output counts.
4. **Full Lifecycle CRUD**: Validates creating, editing, updating priority, and deleting tasks.

---

## 📝 Submission Answers & Reflections

### 1. Decisions & Assumptions
- **SQLite Choice**: Used `better-sqlite3` for high-performance, zero-latency synchronous database calls with zero external database container setup required.
- **Dual Move Mechanism**: To provide both an engaging UX and 100% accessibility, tasks support **HTML5 Drag-and-Drop** AND a **Quick Move Dropdown Control** on each card.
- **Backend Title Enforcement**: Validated titles using `title.trim().length > 0` on both Express endpoint handlers and SQLite `CHECK` constraints to ensure bad data can never enter the database.
- **Graceful Error Recovery**: Failed backend requests display a dismissible Toast alert notification with clear error details rather than crashing or showing a blank screen.

### 2. What I Would Improve or Add With More Time
- **In-Column Reordering**: Drag-and-drop position reordering within the same column with live drop indicator lines.
- **Multi-Board Workspaces**: Support creating new boards, editing column names, and reordering columns.
- **Realtime Sync**: Add Server-Sent Events (SSE) or WebSockets so multiple browser tabs sync live card movements instantly.

### 3. Time Spent
- **Roughly 4 hours total**:
  - ~45 mins: Database schema DDL, indexing, seed script design, and SQL query optimization.
  - ~1 hr: Express API implementation, validation middleware, and Vitest test suite.
  - ~1.5 hrs: React frontend, Kanban drag-and-drop grid, modal forms, CSS design system, and toast error handling.
  - ~45 mins: Testing, verification, docker setup, and documentation.

### 4. What I Found Genuinely Interesting / Learned
- **SQLite Foreign Key Pragmas**: I found it interesting that SQLite disables foreign key enforcement by default for backward compatibility. Enabling `PRAGMA foreign_keys = ON;` explicitly in `better-sqlite3` ensures `ON DELETE CASCADE` and FK integrity work cleanly.
- **SQL Aggregation vs. JS Array Filtering**: Writing the `LEFT JOIN` for task counts per column was a great reminder of how cleaner and more performant it is to let the database handle counts, ensuring columns with zero tasks still show up with `0` rather than disappearing from the UI.

---

## 📁 Repository Folder Structure
```
taskflow/
├── schema.sql              # Relational DDL schema with FKs and indexes
├── seed.sql                # Initial seed data script
├── README.md               # Setup instructions, decisions, and reflections
├── docker-compose.yml      # Optional Docker Compose configuration
├── package.json            # Root workspace runner (concurrently dev & test)
├── server/                 # Express + TypeScript + SQLite backend
│   ├── src/
│   │   ├── index.ts        # Server entry point
│   │   ├── db/
│   │   │   └── database.ts # Database setup & evaluated SQL queries
│   │   ├── routes/
│   │   │   ├── boards.ts   # Board & SQL insights endpoints
│   │   │   └── tasks.ts    # Task CRUD & move endpoints
│   │   └── tests/
│   │       └── tasks.test.ts # Vitest backend test suite
│   └── vitest.config.ts
└── client/                 # React + TypeScript + Vite frontend
    └── src/
        ├── App.tsx         # Main application container & state
        ├── components/
        │   ├── Header.tsx      # Controls, title search, priority filter
        │   ├── KanbanBoard.tsx # Column grid layout
        │   ├── Column.tsx      # Column header & drag-drop targets
        │   ├── TaskCard.tsx    # Card UI with quick move dropdown & drag handles
        │   ├── TaskModal.tsx   # Accessible task create & edit modal
        │   ├── StatsModal.tsx  # Raw SQL query insights modal
        │   └── Toast.tsx       # Alert error notification system
        └── index.css       # Design system CSS with dark theme aesthetics
```
