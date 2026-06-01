'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { Monitor, Cpu, User, PlayCircle, StopCircle, RefreshCw } from 'lucide-react';
import { updatePCStatus } from '@/lib/sync';

export default function PCMonitoringPage() {
  const { pcs, setPCs, user } = useStore();
  const [loading, setLoading] = useState(true);
  const [selectedPC, setSelectedPC] = useState(null);
  
  // Workstation edit form
  const [status, setStatus] = useState('idle');
  const [activeWork, setActiveWork] = useState('');

  const fetchPCSessions = async () => {
    try {
      const res = await fetch('/api/pc');
      const data = await res.json();
      if (data.success) {
        setPCs(data.sessions);
      }
    } catch (err) {
      console.error('Error fetching PC sessions:', err);
    }
  };

  useEffect(() => {
    fetchPCSessions().then(() => setLoading(false));

    // Socket status triggers local update through global connectSocket state,
    // so we don't need manual sync listeners unless we want to trigger fetches
    const handleSync = () => {
      fetchPCSessions();
    };
    
    window.addEventListener('sync-action', handleSync);
    return () => window.removeEventListener('sync-action', handleSync);
  }, [setPCs]);

  const handleEditClick = (pc) => {
    setSelectedPC(pc);
    setStatus(pc.status);
    setActiveWork(pc.activeWork);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedPC) return;

    const opName = user?.name || user?.username || 'Operator';
    const payload = {
      pcNumber: selectedPC.pcNumber,
      status,
      activeWork: status === 'idle' ? '' : activeWork,
      operatorName: status === 'idle' ? '' : opName
    };

    try {
      const res = await fetch('/api/pc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        // Broadcast in real-time to other PCs
        updatePCStatus(selectedPC.pcNumber, status, status === 'idle' ? '' : activeWork, status === 'idle' ? '' : opName);
        setSelectedPC(null);
        fetchPCSessions();
      }
    } catch (err) {
      console.error('Update PC status error:', err);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden">
      
      {/* Header section */}
      <div className="flex items-center justify-between shrink-0">
        <div className="text-left">
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">PC Workstation Monitor</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Track operations across computers, monitor active tickets, and sync operator sessions.</p>
        </div>
        <button
          onClick={fetchPCSessions}
          className="p-2 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer"
          title="Refresh Workstations"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Grid listing */}
      <div className="flex-1 overflow-y-auto pr-1">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse py-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-44 bg-slate-100 dark:bg-slate-900 rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 py-2">
            {pcs.map((pc) => {
              const isWorking = pc.status === 'working';
              return (
                <div
                  key={pc.pcNumber}
                  onClick={() => handleEditClick(pc)}
                  className={`p-6 border rounded-3xl bg-white dark:bg-slate-900 flex flex-col justify-between gap-5 cursor-pointer relative overflow-hidden transition-all duration-200 hover:shadow-lg text-left ${
                    isWorking 
                      ? 'border-sky-200 dark:border-sky-950 shadow-sm shadow-sky-50' 
                      : 'border-slate-100 dark:border-slate-800 hover:border-slate-200'
                  }`}
                >
                  
                  {/* Status Indicator Led */}
                  <div className="absolute top-5 right-5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                    <span className={`w-2 h-2 rounded-full ${isWorking ? 'bg-sky-500 animate-pulse' : 'bg-slate-400'}`} />
                    <span className={isWorking ? 'text-sky-500' : 'text-slate-400'}>
                      {pc.status}
                    </span>
                  </div>

                  {/* Monitor mockup header */}
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-2xl ${isWorking ? 'bg-sky-50 dark:bg-sky-950/20 text-sky-500' : 'bg-slate-50 dark:bg-slate-800 text-slate-400'}`}>
                      <Monitor className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-extrabold text-base text-slate-800 dark:text-slate-100">{pc.pcNumber}</span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider">Workstation</span>
                    </div>
                  </div>

                  {/* Work description */}
                  <div className="flex flex-col gap-1 border-t border-slate-50 dark:border-slate-850 pt-4">
                    {isWorking ? (
                      <>
                        <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1"><Cpu className="w-3.5 h-3.5" /> Processing Work</span>
                        <p className="font-bold text-sm text-slate-700 dark:text-slate-350 line-clamp-1">{pc.activeWork}</p>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1"><User className="w-3 h-3 text-slate-400" /> Operator: {pc.operatorName}</span>
                      </>
                    ) : (
                      <div className="py-2 text-xs text-slate-400 italic">
                        Terminal is currently idle
                      </div>
                    )}
                  </div>

                  {/* Footer update trigger instruction */}
                  <div className="text-[9px] text-slate-400 leading-none">
                    Click card to modify status
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modify PC Session Status Modal */}
      {selectedPC && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl shadow-2xl p-6 flex flex-col gap-5 text-left relative overflow-hidden animate-slide-up">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Set {selectedPC.pcNumber} Status</h3>
              <button 
                onClick={() => setSelectedPC(null)} 
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="flex flex-col gap-4">
              
              {/* Status toggles */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Select Status</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus('idle')}
                    className={`py-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      status === 'idle' 
                        ? 'border-slate-350 bg-slate-50 text-slate-700 font-bold' 
                        : 'border-slate-200 text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <StopCircle className="w-4 h-4 text-slate-500" />
                    <span>Idle (Clear terminal)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('working')}
                    className={`py-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      status === 'working' 
                        ? 'border-sky-500 bg-sky-50/50 text-sky-600 font-bold' 
                        : 'border-slate-200 text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <PlayCircle className="w-4 h-4 text-sky-500" />
                    <span>Working (Assign task)</span>
                  </button>
                </div>
              </div>

              {/* Task detail info (Only if status is working) */}
              {status === 'working' && (
                <div className="flex flex-col gap-1.5 animate-slide-down">
                  <label className="text-xs font-semibold text-slate-500">Active Work Details *</label>
                  <input
                    type="text"
                    required
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. Passport Registration / Form correction"
                    value={activeWork}
                    onChange={(e) => setActiveWork(e.target.value)}
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full mt-2 py-3 bg-sky-500 text-white font-bold hover:bg-sky-600 active:scale-95 transition-all rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-sky-100 dark:shadow-none"
              >
                Save Workstation Status
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
