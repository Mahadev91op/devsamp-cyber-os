'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, User, FileText, ArrowRight, Settings, LayoutGrid, Terminal, Cpu } from 'lucide-react';

export default function CommandPalette({ onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef(null);

  // Default menu routes
  const menuItems = [
    { type: 'navigation', label: 'Go to Dashboard Overview', path: '/dashboard', icon: LayoutGrid },
    { type: 'navigation', label: 'Go to Customer CRM', path: '/dashboard/crm', icon: User },
    { type: 'navigation', label: 'Go to Service Launcher', path: '/dashboard/services', icon: Terminal },
    { type: 'navigation', label: 'Go to Billing Center', path: '/dashboard/billing', icon: FileText },
    { type: 'navigation', label: 'Go to Print Logs Counter', path: '/dashboard/print', icon: Cpu },
    { type: 'navigation', label: 'Go to Tasks Kanban Board', path: '/dashboard/tasks', icon: Settings },
    { type: 'navigation', label: 'Go to Live PC Monitor', path: '/dashboard/pc-monitoring', icon: Cpu },
    { type: 'navigation', label: 'Go to AI Document Assistant', path: '/dashboard/ai-assistant', icon: Terminal },
  ];

  // Auto-focus input
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  // Search logic: queries API / db or falls back to filtering routes
  useEffect(() => {
    if (!query.trim()) {
      setResults(menuItems);
      setSelectedIndex(0);
      return;
    }

    const searchLower = query.toLowerCase();

    // Query databases dynamically via APIs
    const performSearch = async () => {
      try {
        // Fetch matching services
        const servRes = await fetch(`/api/services?search=${encodeURIComponent(query)}`);
        const servData = await servRes.json();
        
        // Fetch matching customers
        const custRes = await fetch(`/api/customers?search=${encodeURIComponent(query)}`);
        const custData = await custRes.json();

        const filteredMenu = menuItems.filter(item => 
          item.label.toLowerCase().includes(searchLower)
        );

        const serviceResults = (servData.services || []).map(s => ({
          type: 'service',
          label: `Launch Service: ${s.name} (₹${s.baseCharges + s.govtFees})`,
          path: `/dashboard/billing?serviceId=${s._id}&customerName=&customerMobile=`,
          icon: Terminal
        }));

        const customerResults = (custData.customers || []).map(c => ({
          type: 'customer',
          label: `View CRM: ${c.name} (${c.mobile})`,
          path: `/dashboard/crm?customerId=${c._id}`,
          icon: User
        }));

        setResults([...filteredMenu, ...serviceResults, ...customerResults]);
        setSelectedIndex(0);
      } catch (err) {
        console.error('Command search error:', err);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      performSearch();
    }, 150);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, results.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + results.length) % Math.max(1, results.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [results, selectedIndex]);

  const handleSelect = (item) => {
    router.push(item.path);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[99999] bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-start justify-center pt-24 px-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl shadow-slate-900/20 overflow-hidden flex flex-col transform transition-all duration-300">
        
        {/* Search header */}
        <div className="flex items-center gap-3 px-4 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full py-4 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 bg-transparent border-0 outline-0 focus:ring-0 text-md"
            placeholder="Type 'Passport', 'PAN', a customer name, phone number, or path..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button 
            onClick={onClose} 
            className="px-2 py-1 text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-md shrink-0 cursor-pointer"
          >
            Esc
          </button>
        </div>

        {/* Results body */}
        <div className="max-h-[350px] overflow-y-auto p-2 flex flex-col gap-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-sm flex flex-col items-center justify-center gap-2">
              <p>No results found for &ldquo;{query}&rdquo;</p>
              <p className="text-xs text-slate-400">Try checking spelling or search a different term.</p>
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon || ArrowRight;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={idx}
                  onClick={() => handleSelect(item)}
                  className={`flex items-center justify-between px-3 py-3 rounded-xl cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? 'bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-300 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'}`} />
                    <span className="text-sm">{item.label}</span>
                  </div>
                  {isSelected && (
                    <span className="text-xs text-sky-600 dark:text-sky-400 flex items-center gap-1 font-normal">
                      Launch ↵
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500 text-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span>↑↓ to navigate</span>
            <span>↵ to select</span>
          </div>
          <div>
            <span>DEVSAMP CYBER OS</span>
          </div>
        </div>

      </div>
    </div>
  );
}
