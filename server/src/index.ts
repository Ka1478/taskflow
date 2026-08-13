import express from 'express';
import cors from 'cors';
import { initDatabase } from './db/database';
import boardsRouter from './routes/boards';
import tasksRouter from './routes/tasks';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(cors());
app.use(express.json());

// Initialize SQLite Database schema & seeds
initDatabase();

// API Routes
app.use('/api/boards', boardsRouter);
app.use('/api/tasks', tasksRouter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Central error handler
app.use(errorHandler);

const PORT = process.env.PORT || 3001;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 TaskFlow Server running on http://localhost:${PORT}`);
  });
}
