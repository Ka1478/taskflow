import React from 'react';
import { Task, Column } from '../types';
import { Edit2, Trash2, GripVertical } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  columns: Column[];
  onEdit: (task: Task) => void;
  onDelete: (taskId: number) => void;
  onMoveColumn: (taskId: number, targetColumnId: number) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  columns,
  onEdit,
  onDelete,
  onMoveColumn,
}) => {
  const [isDragging, setIsDragging] = React.useState(false);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ taskId: task.id, fromColumnId: task.column_id }));
    e.dataTransfer.effectAllowed = 'move';
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const priorityClass = {
    High: 'priority-high',
    Medium: 'priority-medium',
    Low: 'priority-low',
  }[task.priority] || 'priority-medium';

  return (
    <div
      className={`task-card ${isDragging ? 'dragging' : ''}`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="task-card-header">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem', flex: 1 }}>
          <GripVertical size={16} style={{ color: 'var(--text-dim)', marginTop: '2px', cursor: 'grab' }} />
          <h3 className="task-card-title">{task.title}</h3>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <button 
            className="btn-icon" 
            onClick={() => onEdit(task)} 
            title="Edit Task"
          >
            <Edit2 size={14} />
          </button>
          <button 
            className="btn-icon" 
            onClick={() => onDelete(task.id)} 
            title="Delete Task"
            style={{ color: '#fb7185' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {task.description && (
        <p className="task-card-desc">{task.description}</p>
      )}

      <div className="task-card-footer">
        <span className={`priority-badge ${priorityClass}`}>
          {task.priority}
        </span>

        {/* Quick Column Move Selector (Requirement 2.2 control) */}
        <select
          className="quick-move-select"
          value={task.column_id}
          onChange={(e) => onMoveColumn(task.id, Number(e.target.value))}
          onClick={(e) => e.stopPropagation()}
          title="Move to another column"
        >
          {columns.map((col) => (
            <option key={col.id} value={col.id}>
              Move to {col.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
