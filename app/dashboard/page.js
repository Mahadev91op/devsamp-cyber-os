'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { 
  TrendingUp, Users, DollarSign, ListTodo, Printer, Scan, Scroll, 
  Terminal, ShieldCheck, Activity, Award, UserPlus 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

export default function DashboardOverview() {
  const { user } = useStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [isMounted, setIsMounted] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/analytics');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setChartData(data.chartData);
        setCategoryData(data.categoryData);
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/activity');
      const data = await res.json();
      if (data.success) {
        setActivityLogs(data.logs);
      }
    } catch (err) {
      console.error('Error fetching activity logs:', err);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    fetchAnalytics().then(() => setLoading(false));
    fetchLogs();

    // Listen to real-time sync actions from other PCs
    const handleSync = (e) => {
      console.log('Realtime sync event received:', e.detail);
      fetchAnalytics();
      fetchLogs();
    };

    window.addEventListener('sync-action', handleSync);
    window.addEventListener('notification-received', handleSync);

    return () => {
      window.removeEventListener('sync-action', handleSync);
      window.removeEventListener('notification-received', handleSync);
    };
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex flex-col gap-6 w-full animate-pulse">
        <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-80 lg:col-span-2 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  // Soft blue / Sky blue curated HSL values
  const COLORS = ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe'];

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto">
      {/* Welcome Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Overview Dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Hi {user?.name || 'Operator'}, here is your cafe status summary.</p>
        </div>
        <div className="flex items-center gap-2 text-xs border border-sky-100 dark:border-slate-800 bg-sky-50/50 dark:bg-slate-900/50 px-3 py-1.5 rounded-xl text-sky-700 dark:text-sky-400 font-semibold w-fit">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Real-time Sync Active</span>
        </div>
      </div>

      {/* Grid statistics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Revenue */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col gap-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full translate-x-8 -translate-y-8" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Today&apos;s Revenue</span>
            <div className="p-2 bg-sky-50 dark:bg-slate-800 rounded-lg text-sky-600 dark:text-sky-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-sans">₹{stats.todayRevenue}</span>
            <span className="text-[10px] text-slate-400 mt-1">Cleared today</span>
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col gap-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full translate-x-8 -translate-y-8" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Monthly Revenue</span>
            <div className="p-2 bg-blue-50 dark:bg-slate-800 rounded-lg text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-sans">₹{stats.monthRevenue}</span>
            <span className="text-[10px] text-slate-400 mt-1">Calculated monthly</span>
          </div>
        </div>

        {/* CRM Customers */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col gap-2 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active Customers</span>
            <div className="p-2 bg-sky-50 dark:bg-slate-800 rounded-lg text-sky-600 dark:text-sky-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-sans">{stats.activeCustomers} / {stats.totalCustomers}</span>
            <span className="text-[10px] text-slate-400 mt-1">30 days retention</span>
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col gap-2 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Operations</span>
            <div className="p-2 bg-amber-50 dark:bg-slate-800 rounded-lg text-amber-600 dark:text-amber-400">
              <ListTodo className="w-4 h-4" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-sans">{stats.pendingTasks}</span>
            <span className="text-[10px] text-slate-400 mt-1">Tasks in pipeline</span>
          </div>
        </div>
      </div>

      {/* Printing counters breakdown strip */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl grid grid-cols-2 md:grid-cols-4 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="flex items-center gap-3 px-2 py-1">
          <Printer className="w-5 h-5 text-sky-500 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Prints Volume</span>
            <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{stats.printCount} units</span>
          </div>
        </div>
        <div className="flex items-center gap-3 px-4 py-1 col-span-1">
          <Scan className="w-5 h-5 text-indigo-500 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Scans Volume</span>
            <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{stats.scanCount} units</span>
          </div>
        </div>
        <div className="flex items-center gap-3 px-4 py-1 col-span-1">
          <Scroll className="w-5 h-5 text-emerald-500 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Xerox Copies</span>
            <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{stats.xeroxCount} units</span>
          </div>
        </div>
        <div className="flex items-center gap-3 px-4 py-1 col-span-1">
          <Award className="w-5 h-5 text-amber-500 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Lamination</span>
            <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{stats.laminationCount} units</span>
          </div>
        </div>
      </div>

      {/* Analytics Chart Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend chart */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col gap-4 lg:col-span-2">
          <div>
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Revenue Trend (Last 7 Days)</h3>
            <p className="text-[10px] text-slate-400">Tracks transaction volume changes daily</p>
          </div>
          <div className="h-64 w-full">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#64748b" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      borderColor: '#e2e8f0',
                      borderRadius: 12,
                      fontSize: 12,
                      color: '#0f172a'
                    }} 
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#0ea5e9" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Share chart */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col gap-4">
          <div>
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Service Category Split</h3>
            <p className="text-[10px] text-slate-400">Total earnings share by category</p>
          </div>
          <div className="h-64 w-full flex items-center justify-center relative">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      borderColor: '#e2e8f0',
                      borderRadius: 12,
                      fontSize: 11,
                      color: '#0f172a'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            {/* Center Legend info */}
            <div className="absolute flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Revenue</span>
              <span className="text-md font-extrabold text-slate-700 dark:text-slate-200">₹{stats.monthRevenue}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Activity Feed */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-500 animate-pulse" />
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Live Cafe Activity Log</h3>
          </div>
          <span className="text-[10px] text-slate-400 uppercase font-semibold">Real-time Feed</span>
        </div>
        <div className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800 max-h-[300px] overflow-y-auto pr-2">
          {activityLogs.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No recent operator actions logged
            </div>
          ) : (
            activityLogs.map((log) => (
              <div key={log._id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-500">
                    {log.action.includes('LOGIN') ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> :
                     log.action.includes('INVOICE') || log.action.includes('BILL') ? <Scroll className="w-3.5 h-3.5 text-sky-500" /> :
                     log.action.includes('CUSTOMER') ? <UserPlus className="w-3.5 h-3.5 text-blue-500" /> : <Terminal className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Operator <strong>{log.username}</strong>: {log.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400">{log.details}</span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">
                  {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
