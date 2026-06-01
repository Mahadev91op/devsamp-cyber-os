'use client';

import { useState, useEffect } from 'react';
import { Search, UserPlus, Phone, CreditCard, Mail, MapPin, Calendar, Clock, FileText, ChevronRight } from 'lucide-react';
import { triggerSync, triggerNotification } from '@/lib/sync';

export default function CRMPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form states
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchCustomers = async (query = '') => {
    try {
      const res = await fetch(`/api/customers?search=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) {
        setCustomers(data.customers);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
    }
  };

  const fetchTimeline = async (id) => {
    setLoadingTimeline(true);
    try {
      const res = await fetch(`/api/customers/${id}/timeline`);
      const data = await res.json();
      if (data.success) {
        setTimeline(data.timeline);
      }
    } catch (err) {
      console.error('Error fetching timeline:', err);
    } finally {
      setLoadingTimeline(false);
    }
  };

  useEffect(() => {
    fetchCustomers().then(() => setLoading(false));

    const handleSync = () => {
      fetchCustomers();
    };

    window.addEventListener('sync-action', handleSync);
    return () => window.removeEventListener('sync-action', handleSync);
  }, []);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearch(value);
    fetchCustomers(value);
  };

  const handleSelectCustomer = (cust) => {
    setSelectedCustomer(cust);
    fetchTimeline(cust._id);
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mobile, email, address, aadhaarNumber, notes }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setFormSuccess('Customer added successfully!');
        // Refresh customer list
        fetchCustomers(search);
        
        // Notify other terminals in real-time
        triggerSync('customer-added');
        triggerNotification('New Customer Registered', `${name} (${mobile}) registered successfully.`, 'customer');

        // Reset form
        setName('');
        setMobile('');
        setEmail('');
        setAddress('');
        setAadhaarNumber('');
        setNotes('');
        setTimeout(() => {
          setFormOpen(false);
          setFormSuccess('');
        }, 1000);
      } else {
        setFormError(data.error || 'Failed to add customer. Please try again.');
      }
    } catch (err) {
      console.error('Add customer error:', err);
      setFormError('Connection failed.');
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden">
      
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Customer CRM</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Search customer records, view service histories, and manage timelines.</p>
        </div>
        
        <button
          onClick={() => setFormOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-bold rounded-xl text-sm transition-all duration-150 shadow-md shadow-sky-100 dark:shadow-none cursor-pointer w-fit"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Customer</span>
        </button>
      </div>

      {/* Main CRM split pane */}
      <div className="flex flex-1 gap-6 overflow-hidden min-h-0">
        
        {/* Left Side: Directory & List */}
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col gap-4 overflow-hidden">
          
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              placeholder="Search by Name, Mobile Number, or Aadhaar..."
              value={search}
              onChange={handleSearchChange}
            />
          </div>

          {/* Directory lists */}
          <div className="flex-1 overflow-y-auto pr-1">
            {loading ? (
              <div className="flex flex-col gap-3 py-6 animate-pulse">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-xl" />
                ))}
              </div>
            ) : customers.length === 0 ? (
              <div className="py-24 text-center text-slate-500 dark:text-slate-400 text-sm">
                No customer profiles match your search filter.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {customers.map((c) => (
                  <div
                    key={c._id}
                    onClick={() => handleSelectCustomer(c)}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 cursor-pointer transition-all duration-150 ${
                      selectedCustomer?._id === c._id
                        ? 'border-sky-500 bg-sky-50/50 dark:bg-slate-800/80'
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/20'
                    }`}
                  >
                    <div className="flex flex-col gap-1 text-left min-w-0">
                      <span className="font-bold text-sm text-slate-800 dark:text-slate-200 truncate">{c.name}</span>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {c.mobile}</span>
                        {c.aadhaarNumber && (
                          <span className="flex items-center gap-1"><CreditCard className="w-3 h-3" /> Aadhaar: {c.aadhaarNumber}</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Timeline Draw / Panel */}
        <div className="w-96 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col gap-5 overflow-hidden">
          
          {!selectedCustomer ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 p-6">
              <Calendar className="w-12 h-12 mb-3 text-slate-200 dark:text-slate-800" />
              <h4 className="font-semibold text-sm">No Customer Selected</h4>
              <p className="text-xs max-w-xs mt-1 leading-normal">Select a customer from the directory to review their service history timeline and contact details.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden text-left gap-5">
              
              {/* Profile Details Header */}
              <div className="flex flex-col gap-1 border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">{selectedCustomer.name}</h3>
                <span className="text-xs text-sky-500 font-medium">Customer Profile</span>
              </div>

              {/* Core contacts fields */}
              <div className="flex flex-col gap-2.5 text-xs text-slate-600 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">{selectedCustomer.mobile}</span>
                </div>
                {selectedCustomer.email && (
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{selectedCustomer.email}</span>
                  </div>
                )}
                {selectedCustomer.address && (
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{selectedCustomer.address}</span>
                  </div>
                )}
                {selectedCustomer.notes && (
                  <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <span className="font-bold text-[10px] uppercase text-slate-400 block mb-0.5">Notes</span>
                    <p className="text-slate-500 dark:text-slate-400 leading-normal">{selectedCustomer.notes}</p>
                  </div>
                )}
              </div>

              {/* Service History Timeline */}
              <div className="flex-1 flex flex-col overflow-hidden">
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">Service Timeline</h4>
                
                <div className="flex-1 overflow-y-auto pr-1 relative">
                  {loadingTimeline ? (
                    <div className="flex flex-col gap-4 animate-pulse py-2">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="h-12 bg-slate-50 dark:bg-slate-800 rounded-lg" />
                      ))}
                    </div>
                  ) : timeline.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      No invoices logged for this customer.
                    </div>
                  ) : (
                    <div className="relative border-l border-slate-100 dark:border-slate-800 ml-2.5 pl-6 flex flex-col gap-5 py-2">
                      {timeline.map((item, idx) => {
                        const year = new Date(item.date).getFullYear();
                        return (
                          <div key={idx} className="relative group text-left">
                            {/* Dot icon indicator */}
                            <span className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-white dark:ring-slate-900 group-hover:scale-125 transition-transform" />
                            
                            <div className="flex flex-col gap-0.5">
                              {/* Date stamp year group */}
                              <span className="text-[10px] font-bold text-sky-500">{year}</span>
                              {item.items.map((srv, sIdx) => (
                                <span key={sIdx} className="font-bold text-sm text-slate-800 dark:text-slate-200">
                                  {srv.name}
                                </span>
                              ))}
                              <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                                <span className="flex items-center gap-0.5"><Clock className="w-3 h-3" /> {new Date(item.date).toLocaleDateString()}</span>
                                <span className="flex items-center gap-0.5"><FileText className="w-3 h-3" /> {item.invoiceNumber}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* Add Customer Modal Drawer */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-3xl shadow-2xl p-6 flex flex-col gap-5 text-left relative overflow-hidden animate-slide-up">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Add Customer Profile</h3>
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

            {formSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-semibold text-center">
                {formSuccess}
              </div>
            )}

            <form onSubmit={handleAddCustomer} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Full Name *</label>
                  <input
                    type="text"
                    required
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. Ramesh Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. 9876543210"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Email Address</label>
                  <input
                    type="email"
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. ramesh@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Aadhaar Number</label>
                  <input
                    type="text"
                    maxLength={12}
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. 123456789012"
                    value={aadhaarNumber}
                    onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Residential Address</label>
                <input
                  type="text"
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  placeholder="e.g. Ward 4, Main Road, New Delhi"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Operator Notes</label>
                <textarea
                  rows={2}
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none resize-none"
                  placeholder="e.g. VIP client, preferred payment cash"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 bg-sky-500 text-white font-bold hover:bg-sky-600 active:scale-95 transition-all rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-sky-100 dark:shadow-none"
              >
                Save Profile
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
