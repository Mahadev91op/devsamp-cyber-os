'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/lib/store';
import {
  LayoutDashboard,
  Users,
  Folder,
  Terminal,
  Receipt,
  Printer,
  ListTodo,
  MonitorCheck,
  Bot,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useStore();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { label: 'CRM / Customers', href: '/dashboard/crm', icon: Users },
    { label: 'Document Vault', href: '/dashboard/documents', icon: Folder },
    { label: 'Service Launcher', href: '/dashboard/services', icon: Terminal },
    { label: 'Billing & Invoices', href: '/dashboard/billing', icon: Receipt },
    { label: 'Print Center', href: '/dashboard/print', icon: Printer },
    { label: 'Kanban Tasks', href: '/dashboard/tasks', icon: ListTodo },
    { label: 'PC Workstations', href: '/dashboard/pc-monitoring', icon: MonitorCheck },
    { label: 'AI Document Assistant', href: '/dashboard/ai-assistant', icon: Bot },
  ];

  return (
    <div
      className={`relative h-full border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-300 flex flex-col justify-between z-20 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div>
        {/* Header Branding */}
        <div className="h-16 flex items-center px-4 justify-between border-b border-slate-100 dark:border-slate-800">
          {!collapsed ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center font-bold text-white shadow-md shadow-sky-200 dark:shadow-none">
                DS
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-sm tracking-tight text-slate-800 dark:text-slate-100">CYBER OS</span>
                <span className="text-[10px] text-sky-500 font-semibold uppercase tracking-wider leading-none">Devsamp</span>
              </div>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center font-bold text-white mx-auto shadow-md shadow-sky-200 dark:shadow-none">
              DS
            </div>
          )}

          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden md:flex p-1 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-md cursor-pointer absolute -right-3 top-4 shadow-sm"
          >
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="p-3 flex flex-col gap-1.5 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group text-sm ${
                  isActive
                    ? 'bg-sky-50 dark:bg-slate-800 text-sky-600 dark:text-sky-400 font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title={collapsed ? item.label : ''}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 group-hover:text-slate-500 dark:group-hover:text-slate-300'}`} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Operator profile footer */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-300 shrink-0">
            {user?.name?.charAt(0) || 'O'}
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{user?.name || 'Operator'}</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wide truncate">{user?.role || 'Guest'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
