import React from 'react';
import { Column as ColumnType, Task } from '../types';
import { TaskCard } from './TaskCard';
import { Plus, Inbox } from 'lucide-react';

interface ColumnProps {
  column: ColumnType;
  allColumns: ColumnType[];
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
  onMoveTask: (taskId: number, targetColumnId: number) => void;
  onQuickAddTask: (columnId: number) => void;
}

export const Column: React.FC<ColumnProps> = ({
  column,
  allColumns,
  tasks,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  onQuickAddTask,
}) => {
  const [isDragOver, setIsDragOver] = React.useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    try {
      const dataStr = e.dataTransfer.getData('text/plain');
      if (dataStr) {
        const { taskId } = JSON.parse(dataStr);
        if (taskId) {
          onMoveTask(taskId, column.id);
        }
      }
    } catch (err) {
      console.error('Failed to parse drag drop payload:', err);
    }
  };

  return (
    <div
      className={`kanban-column ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="column-header">
        <div className="column-title-wrap">
          <h2 className="column-title">{column.name}</h2>
          <span className="task-count-badge" title="Total tasks in column">
            {tasks.length}
          </span>
        </div>
        <button
          className="btn-icon"
          onClick={() => onQuickAddTask(column.id)}
          title={`Add task to ${column.name}`}
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="task-list">
        {tasks.length === 0 ? (
          <div className="empty-column">
            <Inbox size={28} style={{ opacity: 0.4, marginBottom: '0.4rem' }} />
            <p>No tasks here</p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              columns={allColumns}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onMoveColumn={onMoveTask}
            />
          ))
        )}
      </div>
    </div>
  );
};
