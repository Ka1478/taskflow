import React, { useState, useEffect, useCallback } from 'react';
import { Board, Task, Priority } from './types';
import { api } from './api/client';
import { Header } from './components/Header';
import { KanbanBoard } from './components/KanbanBoard';
import { TaskModal } from './components/TaskModal';
import { StatsModal } from './components/StatsModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export const App: React.FC = () => {
  const [board, setBoard] = useState<Board | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialError, setInitialError] = useState('');
  
  // Filtering states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<Priority | 'All'>('All');
  
  // Modal states
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [quickAddColumnId, setQuickAddColumnId] = useState<number | undefined>(undefined);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);

  // Toast notifications state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: 'error' | 'success', message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Fetch Board Data
  const loadBoard = useCallback(async () => {
    try {
      setLoading(true);
      setInitialError('');
      const data = await api.getBoard(1);
      setBoard(data);
    } catch (err: any) {
      const msg = err.message || 'Failed to connect to TaskFlow server.';
      setInitialError(msg);
      addToast('error', msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  // Create or Update Task Handler
  const handleSaveTask = async (taskData: {
    id?: number;
    column_id: number;
    title: string;
    description: string;
    priority: Priority;
  }) => {
    try {
      if (taskData.id) {
        // Edit existing task
        await api.updateTask(taskData.id, {
          title: taskData.title,
          description: taskData.description,
          priority: taskData.priority,
          column_id: taskData.column_id,
        });
        addToast('success', 'Task updated successfully!');
      } else {
        // Create new task
        await api.createTask({
          column_id: taskData.column_id,
          title: taskData.title,
          description: taskData.description,
          priority: taskData.priority,
        });
        addToast('success', 'New task created!');
      }
      await loadBoard();
    } catch (err: any) {
      addToast('error', err.message || 'Failed to save task.');
      throw err;
    }
  };

  // Delete Task Handler
  const handleDeleteTask = async (taskId: number) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    // Optimistic removal
    if (board) {
      const prevBoard = { ...board };
      setBoard({
        ...board,
        columns: board.columns.map((col) => ({
          ...col,
          tasks: col.tasks.filter((t) => t.id !== taskId),
        })),
      });

      try {
        await api.deleteTask(taskId);
        addToast('success', 'Task deleted.');
      } catch (err: any) {
        setBoard(prevBoard); // Revert on failure
        addToast('error', err.message || 'Failed to delete task.');
      }
    }
  };

  // Move Task Handler (Drag-and-Drop or Quick Dropdown)
  const handleMoveTask = async (taskId: number, targetColumnId: number) => {
    if (!board) return;

    // Find source column & task
    let sourceColId: number | null = null;
    let targetTask: Task | null = null;

    for (const col of board.columns) {
      const t = col.tasks.find((item) => item.id === taskId);
      if (t) {
        sourceColId = col.id;
        targetTask = t;
        break;
      }
    }

    if (!targetTask || sourceColId === targetColumnId) return;

    // Optimistic UI Update
    const previousBoardState = JSON.parse(JSON.stringify(board));
    setBoard({
      ...board,
      columns: board.columns.map((col) => {
        if (col.id === sourceColId) {
          return { ...col, tasks: col.tasks.filter((t) => t.id !== taskId) };
        }
        if (col.id === targetColumnId && targetTask) {
          const updatedTask = { ...targetTask, column_id: targetColumnId };
          return { ...col, tasks: [...col.tasks, updatedTask] };
        }
        return col;
      }),
    });

    try {
      await api.moveTask(taskId, targetColumnId);
      addToast('success', 'Task column updated!');
    } catch (err: any) {
      // Revert optimistic change on API failure
      setBoard(previousBoardState);
      addToast('error', err.message || 'Failed to move task.');
    }
  };

  // Modal helper openers
  const handleOpenCreateModal = (columnId?: number) => {
    setEditingTask(null);
    setQuickAddColumnId(columnId);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  };

  return (
    <div className="app-container">
      <Header
        boardTitle={board?.name || 'Task Board'}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedPriority={selectedPriority}
        onPriorityChange={setSelectedPriority}
        onOpenCreateModal={() => handleOpenCreateModal()}
        onOpenStatsModal={() => setIsStatsModalOpen(true)}
      />

      {loading ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw className="spin" size={28} style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ marginLeft: '0.75rem' }}>Loading TaskFlow board...</span>
        </div>
      ) : initialError ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
          <AlertTriangle size={48} style={{ color: '#fb7185', marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Failed to load task board</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: '400px' }}>
            {initialError}
          </p>
          <button className="btn btn-primary" onClick={loadBoard}>
            Retry Connection
          </button>
        </div>
      ) : board ? (
        <KanbanBoard
          columns={board.columns}
          searchQuery={searchQuery}
          selectedPriority={selectedPriority}
          onEditTask={handleOpenEditModal}
          onDeleteTask={handleDeleteTask}
          onMoveTask={handleMoveTask}
          onQuickAddTask={handleOpenCreateModal}
        />
      ) : null}

      {/* Task Modal (Create & Edit) */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        columns={board?.columns || []}
        defaultColumnId={quickAddColumnId}
      />

      {/* SQL Insights Modal */}
      <StatsModal
        isOpen={isStatsModalOpen}
        onClose={() => setIsStatsModalOpen(false)}
        boardId={board?.id || 1}
      />

      {/* Toast Alert Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
