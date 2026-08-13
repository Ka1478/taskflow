import React from 'react';
import { Priority } from '../types';
import { Plus, Database, Search, Filter, Kanban } from 'lucide-react';

interface HeaderProps {
  boardTitle: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedPriority: Priority | 'All';
  onPriorityChange: (p: Priority | 'All') => void;
  onOpenCreateModal: () => void;
  onOpenStatsModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  boardTitle,
  searchQuery,
  onSearchChange,
  selectedPriority,
  onPriorityChange,
  onOpenCreateModal,
  onOpenStatsModal,
}) => {
  return (
    <header className="app-header">
      <div className="brand-section">
        <div className="brand-logo">
          <Kanban size={22} />
        </div>
        <div>
          <h1 className="brand-title">TaskFlow</h1>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {boardTitle}
          </span>
        </div>
      </div>

      <div className="controls-section">
        {/* Title Search Input */}
        <div style={{ position: 'relative' }}>
          <Search 
            size={16} 
            style={{ 
              position: 'absolute', 
              left: '0.75rem', 
              top: '50%', 
              transform: 'translateY(-50%)', 
              color: 'var(--text-dim)' 
            }} 
          />
          <input
            type="text"
            className="search-box"
            placeholder="Search tasks by title..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>

        {/* Priority Filter Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={16} style={{ color: 'var(--text-muted)' }} />
          <select
            className="filter-select"
            value={selectedPriority}
            onChange={(e) => onPriorityChange(e.target.value as Priority | 'All')}
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
        </div>

        {/* SQL Insights Button */}
        <button className="btn btn-secondary" onClick={onOpenStatsModal} title="View DB SQL Query Insights">
          <Database size={16} />
          SQL Insights
        </button>

        {/* Create Task Button */}
        <button className="btn btn-primary" onClick={onOpenCreateModal}>
          <Plus size={18} />
          New Task
        </button>
      </div>
    </header>
  );
};
