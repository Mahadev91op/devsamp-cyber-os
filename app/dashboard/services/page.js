'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { 
  Search, Shield, Star, Plus, Edit3, Trash2,
  ChevronRight, Compass, GraduationCap, Lightbulb, Grid3X3
} from 'lucide-react';
import { triggerSync, triggerNotification } from '@/lib/sync';

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const { user } = useStore();
  const router = useRouter();

  // Admin Add/Edit Form states
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('government');
  const [baseCharges, setBaseCharges] = useState('');
  const [govtFees, setGovtFees] = useState('');
  const [docReqs, setDocReqs] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchServices = async () => {
    try {
      const res = await fetch('/api/services');
      const data = await res.json();
      if (data.success) {
        setServices(data.services);
      }
    } catch (err) {
      console.error('Error fetching services:', err);
    }
  };

  useEffect(() => {
    fetchServices().then(() => setLoading(false));

    const handleSync = () => {
      fetchServices();
    };

    window.addEventListener('sync-action', handleSync);
    return () => window.removeEventListener('sync-action', handleSync);
  }, []);

  const handleLaunch = (srv) => {
    router.push(`/dashboard/billing?serviceId=${srv._id}`);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    setFormError('');

    const body = {
      name,
      category,
      baseCharges: Number(baseCharges) || 0,
      govtFees: Number(govtFees) || 0,
      requiredDocuments: docReqs.split(',').map(s => s.trim()).filter(Boolean),
      isFavorite
    };

    try {
      let res;
      if (editingId) {
        res = await fetch(`/api/services/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/services', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      const data = await res.json();
      if (res.ok && data.success) {
        fetchServices();
        triggerSync('services-updated');
        
        // Reset form
        setName('');
        setCategory('government');
        setBaseCharges('');
        setGovtFees('');
        setDocReqs('');
        setIsFavorite(false);
        setEditingId(null);
        setFormOpen(false);
      } else {
        setFormError(data.error || 'Failed to save service.');
      }
    } catch (err) {
      console.error('Save service error:', err);
      setFormError('Connection failed.');
    }
  };

  const handleEditClick = (srv, e) => {
    e.stopPropagation(); // Prevent launching when clicking edit button
    setEditingId(srv._id);
    setName(srv.name);
    setCategory(srv.category);
    setBaseCharges(srv.baseCharges);
    setGovtFees(srv.govtFees);
    setDocReqs(srv.requiredDocuments.join(', '));
    setIsFavorite(srv.isFavorite);
    setFormOpen(true);
  };

  const handleDelete = async (id, name, e) => {
    e.stopPropagation(); // Prevent launch
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      const res = await fetch(`/api/services/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchServices();
        triggerSync('services-updated');
        triggerNotification('Service Removed', `Service ${name} was deleted.`, 'service');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete service.');
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const toggleFavorite = async (srv, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/services/${srv._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: !srv.isFavorite }),
      });
      if (res.ok) {
        fetchServices();
        triggerSync('services-updated');
      }
    } catch (err) {
      console.error('Favorite toggle error:', err);
    }
  };

  // Filter items
  const filtered = services.filter((srv) => {
    const matchesSearch = srv.name.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === 'all' || srv.category === activeTab || (activeTab === 'favorites' && srv.isFavorite);
    return matchesSearch && matchesTab;
  });

  const categoriesList = [
    { id: 'all', label: 'All Services', icon: Grid3X3 },
    { id: 'favorites', label: 'Favorites', icon: Star },
    { id: 'government', label: 'Government', icon: Shield },
    { id: 'travel', label: 'Travel', icon: Compass },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'utility', label: 'Utilities', icon: Lightbulb },
  ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Service Launcher</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Launch digital cafe services, check pricing, and review document requirements.</p>
        </div>

        {/* Admin only Add service */}
        {(user?.role === 'super_admin' || user?.role === 'admin') && (
          <button
            onClick={() => {
              setEditingId(null);
              setName('');
              setCategory('government');
              setBaseCharges('');
              setGovtFees('');
              setDocReqs('');
              setIsFavorite(false);
              setFormOpen(true);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-bold rounded-xl text-sm transition-all duration-150 shadow-md shadow-sky-100 dark:shadow-none cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Service</span>
          </button>
        )}
      </div>

      {/* Directory & Catalog view */}
      <div className="flex flex-1 gap-6 overflow-hidden min-h-0">
        
        {/* Left Side: Category Navigator Tabs */}
        <div className="w-60 shrink-0 flex flex-col gap-1.5 overflow-y-auto pr-1">
          {categoriesList.map((tab) => {
            const Icon = tab.icon;
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all w-full text-left cursor-pointer ${
                  isSel
                    ? 'bg-sky-50 dark:bg-slate-800 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-slate-800 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isSel ? 'text-sky-500' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Side: Services Grid list */}
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col gap-4 overflow-hidden">
          
          {/* Search bar */}
          <div className="relative shrink-0">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              placeholder="Search government schemes, tickets, admissions, recharge forms..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Grid listing */}
          <div className="flex-1 overflow-y-auto pr-1">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse py-2">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-32 bg-slate-100 dark:bg-slate-800 rounded-2xl" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-24 text-center text-slate-500 dark:text-slate-400 text-sm">
                No services matches current search and category filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-2">
                {filtered.map((srv) => (
                  <div
                    key={srv._id}
                    onClick={() => handleLaunch(srv)}
                    className="p-5 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col justify-between gap-4 cursor-pointer hover:border-sky-300 dark:hover:border-slate-700 hover:shadow-lg hover:shadow-sky-50/50 dark:hover:shadow-none transition-all duration-200 relative group text-left"
                  >
                    
                    {/* Star favorite handle */}
                    <button
                      onClick={(e) => toggleFavorite(srv, e)}
                      className="absolute top-4 right-4 p-1.5 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-amber-500 cursor-pointer"
                    >
                      <Star className={`w-3.5 h-3.5 ${srv.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
                    </button>

                    <div className="flex flex-col gap-1 pr-6 text-left">
                      <span className="text-[10px] text-sky-500 font-bold uppercase tracking-wider">{srv.category}</span>
                      <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                        {srv.name}
                      </h3>
                      {srv.requiredDocuments.length > 0 && (
                        <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          Docs: {srv.requiredDocuments.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 mt-1">
                      <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                        ₹{srv.baseCharges + srv.govtFees} <span className="font-normal text-[10px] text-slate-400">total</span>
                      </span>
                      
                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5">
                        {(user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'manager') && (
                          <button
                            onClick={(e) => handleEditClick(srv, e)}
                            className="p-1 rounded bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-500 dark:text-slate-400 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        )}
                        {user?.role === 'super_admin' && (
                          <button
                            onClick={(e) => handleDelete(srv._id, srv.name, e)}
                            className="p-1 rounded bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 text-rose-600 dark:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                        <ChevronRight className="w-4 h-4 text-sky-500 group-hover:translate-x-1 transition-transform ml-1" />
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Add/Edit Service Modal Drawer */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-3xl shadow-2xl p-6 flex flex-col gap-5 text-left relative overflow-hidden animate-slide-up">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">
                {editingId ? 'Edit Service Details' : 'Add Custom Service'}
              </h3>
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

            <form onSubmit={handleSaveService} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Service Name *</label>
                <input
                  type="text"
                  required
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  placeholder="e.g. Passport Registration"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Category *</label>
                  <select
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:bg-slate-900 rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="government">Government</option>
                    <option value="travel">Travel</option>
                    <option value="education">Education</option>
                    <option value="utility">Utility</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 mt-6">
                  <input
                    type="checkbox"
                    id="favoriteCheck"
                    className="w-4 h-4 accent-sky-500 rounded border-slate-300 focus:ring-sky-500/20"
                    checked={isFavorite}
                    onChange={(e) => setIsFavorite(e.target.checked)}
                  />
                  <label htmlFor="favoriteCheck" className="text-xs font-semibold text-slate-600">Add to Favorites</label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Operator Base Service Fee (₹) *</label>
                  <input
                    type="number"
                    required
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. 150"
                    value={baseCharges}
                    onChange={(e) => setBaseCharges(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Government Portal Fee (₹) *</label>
                  <input
                    type="number"
                    required
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. 1500"
                    value={govtFees}
                    onChange={(e) => setGovtFees(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                  <span>Required Documents Checklist</span>
                  <span className="font-normal text-[10px] text-slate-400">(Comma separated)</span>
                </label>
                <input
                  type="text"
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  placeholder="e.g. Aadhaar Card, Photo, 10th Marksheet"
                  value={docReqs}
                  onChange={(e) => setDocReqs(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 bg-sky-500 text-white font-bold hover:bg-sky-600 active:scale-95 transition-all rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-sky-100 dark:shadow-none"
              >
                Save Catalog Item
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
