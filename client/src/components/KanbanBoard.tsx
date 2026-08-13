import React from 'react';
import { Column as ColumnType, Task, Priority } from '../types';
import { Column } from './Column';

interface KanbanBoardProps {
  columns: ColumnType[];
  searchQuery: string;
  selectedPriority: Priority | 'All';
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
  onMoveTask: (taskId: number, targetColumnId: number) => void;
  onQuickAddTask: (columnId: number) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  columns,
  searchQuery,
  selectedPriority,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  onQuickAddTask,
}) => {
  return (
    <main className="board-main">
      <div className="board-columns">
        {columns.map((column) => {
          // Filter tasks per column based on search query and priority filter
          const filteredTasks = column.tasks.filter((task) => {
            const matchesSearch =
              !searchQuery.trim() ||
              task.title.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
              (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase().trim()));

            const matchesPriority =
              selectedPriority === 'All' || task.priority === selectedPriority;

            return matchesSearch && matchesPriority;
          });

          return (
            <Column
              key={column.id}
              column={column}
              allColumns={columns}
              tasks={filteredTasks}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
              onMoveTask={onMoveTask}
              onQuickAddTask={onQuickAddTask}
            />
          );
        })}
      </div>
    </main>
  );
};
