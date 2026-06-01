'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { Plus, Clock, User, ChevronRight, ChevronLeft, Trash2, Tag } from 'lucide-react';
import { triggerSync, triggerNotification } from '@/lib/sync';

export default function KanbanPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useStore();

  // Task Creation states
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [formError, setFormError] = useState('');

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
      }
    } catch (err) {
      console.error('Error fetching tasks:', err);
    }
  };

  useEffect(() => {
    fetchTasks().then(() => setLoading(false));

    const handleSync = () => {
      fetchTasks();
    };

    window.addEventListener('sync-action', handleSync);
    return () => window.removeEventListener('sync-action', handleSync);
  }, []);

  const moveTask = async (task, nextStatus) => {
    try {
      const res = await fetch(`/api/tasks/${task._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });

      if (res.ok) {
        fetchTasks();
        triggerSync('task-moved');
        triggerNotification('Task Updated', `Task "${task.title}" was moved to ${nextStatus.replace('_', ' ').toUpperCase()}.`, 'task');
      }
    } catch (err) {
      console.error('Error shifting task status:', err);
    }
  };

  const handleDeleteTask = async (id, titleText) => {
    if (!confirm(`Are you sure you want to delete task "${titleText}"?`)) return;
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchTasks();
        triggerSync('task-deleted');
        triggerNotification('Task Deleted', `Task "${titleText}" was removed.`, 'task');
      }
    } catch (err) {
      console.error('Error deleting task:', err);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Task title is required.');
      return;
    }

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, priority, dueDate })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        fetchTasks();
        triggerSync('task-created');
        triggerNotification('New Task Logged', `Task "${title}" logged in queue.`, 'task');
        
        // Reset
        setTitle('');
        setDescription('');
        setPriority('medium');
        setDueDate('');
        setFormOpen(false);
      } else {
        setFormError(data.error || 'Failed to create task.');
      }
    } catch (err) {
      console.error('Create task error:', err);
      setFormError('Connection error.');
    }
  };

  const getPriorityColor = (p) => {
    switch (p) {
      case 'high': return 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30';
      case 'low': return 'bg-slate-50 text-slate-600 border-slate-100 dark:bg-slate-800/40 dark:text-slate-400 dark:border-slate-800';
      default: return 'bg-sky-50 text-sky-600 border-sky-100 dark:bg-sky-950/20 dark:text-sky-400 dark:border-sky-900/30';
    }
  };

  // Group columns
  const pending = tasks.filter(t => t.status === 'pending');
  const inProgress = tasks.filter(t => t.status === 'in_progress');
  const completed = tasks.filter(t => t.status === 'completed');

  const renderColumn = (titleText, list, statusKey) => (
    <div className="flex-1 bg-slate-100/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-4 flex flex-col gap-4 h-full overflow-hidden">
      
      {/* Column Header info */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${
            statusKey === 'pending' ? 'bg-amber-400' :
            statusKey === 'in_progress' ? 'bg-sky-400' : 'bg-emerald-400'
          }`} />
          <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300">{titleText}</h3>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-200/70 dark:bg-slate-800 text-slate-500 rounded-full">
          {list.length}
        </span>
      </div>

      {/* Cards list scroll */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-1 min-h-0">
        {list.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            Drop cards here
          </div>
        ) : (
          list.map((task) => (
            <div
              key={task._id}
              className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl flex flex-col gap-3 text-left hover:shadow-md transition-all duration-150 relative group"
            >
              
              <div className="flex flex-col gap-1 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 border text-[9px] font-bold rounded-full capitalize ${getPriorityColor(task.priority)}`}>
                    {task.priority} priority
                  </span>
                  <button
                    onClick={() => handleDeleteTask(task._id, task.title)}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 text-rose-500 hover:bg-rose-50 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200 leading-snug mt-1">{task.title}</h4>
                {task.description && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed line-clamp-2 mt-0.5">
                    {task.description}
                  </p>
                )}
              </div>

              {/* Card Meta footer */}
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-850 pt-2.5 mt-0.5">
                <div className="flex items-center gap-3 text-[10px] text-slate-400">
                  <span className="flex items-center gap-1"><User className="w-3 h-3" /> {task.assigneeId?.name || 'Operator'}</span>
                  {task.dueDate && (
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(task.dueDate).toLocaleDateString([], { dateStyle: 'short' })}</span>
                  )}
                </div>

                {/* Shifting handlers */}
                <div className="flex items-center gap-1">
                  {statusKey !== 'pending' && (
                    <button
                      onClick={() => moveTask(task, statusKey === 'completed' ? 'in_progress' : 'pending')}
                      className="p-1 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-lg cursor-pointer"
                    >
                      <ChevronLeft className="w-3 h-3 text-slate-500" />
                    </button>
                  )}
                  {statusKey !== 'completed' && (
                    <button
                      onClick={() => moveTask(task, statusKey === 'pending' ? 'in_progress' : 'completed')}
                      className="p-1 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-lg cursor-pointer"
                    >
                      <ChevronRight className="w-3 h-3 text-slate-500" />
                    </button>
                  )}
                </div>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden">
      
      {/* Header action panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Tasks Pipeline</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Manage digital service application jobs, set priorities, and track timelines.</p>
        </div>

        <button
          onClick={() => setFormOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-bold rounded-xl text-sm transition-all duration-150 shadow-md shadow-sky-100 dark:shadow-none cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>New Task Log</span>
        </button>
      </div>

      {/* Kanban columns grid */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 overflow-hidden min-h-0 py-1">
        {loading ? (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-full bg-slate-100 dark:bg-slate-900 rounded-3xl" />
            ))}
          </div>
        ) : (
          <>
            {renderColumn('Pending Backlog', pending, 'pending')}
            {renderColumn('Active Processing', inProgress, 'in_progress')}
            {renderColumn('Completed Archive', completed, 'completed')}
          </>
        )}
      </div>

      {/* Create Task Modal Drawer */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-3xl shadow-2xl p-6 flex flex-col gap-5 text-left relative overflow-hidden animate-slide-up">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Log New Operation Task</h3>
              <button 
                onClick={() => setFormOpen(false)} 
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-950/30 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold text-center">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateTask} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Task Title *</label>
                <input
                  type="text"
                  required
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  placeholder="e.g. Ramesh Kumar - Passport Application Form Upload"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Operation Instructions</label>
                <textarea
                  rows={3}
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none resize-none"
                  placeholder="e.g. Verify voter ID card scan copy before filing NSDL correction portal request."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Priority Level</label>
                  <select
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:bg-slate-900 rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Target Due Date</label>
                  <input
                    type="date"
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:bg-slate-900 rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 bg-sky-500 text-white font-bold hover:bg-sky-600 active:scale-95 transition-all rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-sky-100 dark:shadow-none"
              >
                Create Task Card
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
