import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { CountStatResponse, PriorityFilterResponse, Priority } from '../types';
import { X, Database, Terminal, CheckCircle2 } from 'lucide-react';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  boardId: number;
}

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose, boardId }) => {
  const [countsData, setCountsData] = useState<CountStatResponse | null>(null);
  const [priorityData, setPriorityData] = useState<PriorityFilterResponse | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<Priority>('High');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchStats();
    }
  }, [isOpen, selectedPriority]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');
      const [countsRes, priorityRes] = await Promise.all([
        api.getColumnTaskCounts(boardId),
        api.getTasksByPriority(boardId, selectedPriority),
      ]);
      setCountsData(countsRes);
      setPriorityData(priorityRes);
    } catch (err: any) {
      setError(err.message || 'Failed to execute database stats query.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '650px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Database size={20} style={{ color: 'var(--accent-light)' }} />
            <h2 className="modal-title">Database SQL Query Insights</h2>
          </div>
          <button className="btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          {error && (
            <div style={{ color: '#fb7185', background: 'rgba(244, 63, 94, 0.1)', padding: '0.75rem', borderRadius: '6px' }}>
              {error}
            </div>
          )}

          {/* Section 1: Query 1 (Count of tasks per column) */}
          <div style={{ background: 'var(--bg-primary)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--accent-light)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Terminal size={16} /> Query 1: Task Count Per Column
            </h3>
            
            <code style={{ display: 'block', background: '#0a0f1d', padding: '0.6rem', borderRadius: '4px', fontSize: '0.75rem', color: '#38bdf8', marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
              {countsData?.query || 'SELECT c.id, c.name, COUNT(t.id) FROM columns c LEFT JOIN tasks t ON c.id = t.column_id WHERE c.board_id = ? GROUP BY c.id ORDER BY c.position ASC;'}
            </code>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {countsData?.data.map((col) => (
                <div key={col.column_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem' }}>
                  <span>{col.column_name}</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-main)', background: 'var(--bg-card)', padding: '0.2rem 0.6rem', borderRadius: '12px' }}>
                    {col.task_count} tasks
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Query 2 (Tasks by priority) */}
          <div style={{ background: 'var(--bg-primary)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--accent-light)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Terminal size={16} /> Query 2: Filtered Tasks by Priority
              </h3>

              <select
                className="filter-select"
                style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value as Priority)}
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>

            <code style={{ display: 'block', background: '#0a0f1d', padding: '0.6rem', borderRadius: '4px', fontSize: '0.75rem', color: '#38bdf8', marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
              {priorityData?.query || 'SELECT t.*, c.name FROM tasks t JOIN columns c ON t.column_id = c.id WHERE c.board_id = ? AND t.priority = ? ORDER BY t.created_at DESC;'}
            </code>

            {priorityData?.data.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>No tasks found matching priority "{selectedPriority}".</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {priorityData?.data.map((task) => (
                  <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card)', padding: '0.5rem 0.75rem', borderRadius: '4px', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={14} style={{ color: 'var(--accent-light)' }} />
                      <span style={{ fontWeight: 500 }}>{task.title}</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      In {task.column_name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
