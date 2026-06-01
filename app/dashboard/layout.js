import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

export const metadata = {
  title: 'Dashboard - DEVSAMP CYBER OS',
  description: 'Manage customers, digital services, billing, prints, and PC sessions in real-time.',
};

export default function DashboardLayout({ children }) {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Core Layout container */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top Bar with shortcuts & profile */}
        <Topbar />

        {/* Main page content area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-50/50 dark:bg-slate-950/50">
          {children}
        </main>
      </div>
    </div>
  );
}
