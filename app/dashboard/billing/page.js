'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { 
  Search, FileText, Plus, Trash2, Printer, CreditCard, 
  Check, Clock, User, Phone, CheckCircle, ChevronLeft 
} from 'lucide-react';
import { triggerSync, triggerNotification } from '@/lib/sync';

export default function BillingPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useStore();

  const [activeTab, setActiveTab] = useState('logs'); // logs | new
  const [invoices, setInvoices] = useState([]);
  const [servicesCatalog, setServicesCatalog] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Billing Builder Form States
  const [custName, setCustName] = useState('');
  const [custMobile, setCustMobile] = useState('');
  const [custId, setCustId] = useState(null);
  const [billItems, setBillItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [taxRate, setTaxRate] = useState(0); // GST % if applicable
  const [formError, setFormError] = useState('');
  
  // Print / Preview Receipt State
  const [activeReceipt, setActiveReceipt] = useState(null);

  const fetchInvoices = async (query = '') => {
    try {
      const res = await fetch(`/api/billing?search=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) {
        setInvoices(data.invoices);
      }
    } catch (err) {
      console.error('Error fetching invoices:', err);
    }
  };

  const fetchServicesCatalog = async () => {
    try {
      const res = await fetch('/api/services');
      const data = await res.json();
      if (data.success) {
        setServicesCatalog(data.services);
      }
    } catch (err) {
      console.error('Error fetching services:', err);
    }
  };

  useEffect(() => {
    fetchServicesCatalog();
    fetchInvoices().then(() => setLoading(false));

    const handleSync = () => {
      fetchInvoices();
    };

    window.addEventListener('sync-action', handleSync);
    return () => window.removeEventListener('sync-action', handleSync);
  }, []);

  // Handle URL Pre-fill for launched services
  useEffect(() => {
    const serviceId = searchParams.get('serviceId');
    if (serviceId && servicesCatalog.length > 0) {
      const srv = servicesCatalog.find(s => s._id === serviceId);
      if (srv) {
        setActiveTab('new');
        // Pre-populate launched service into bill items
        setBillItems([{
          serviceId: srv._id,
          name: srv.name,
          qty: 1,
          charges: srv.baseCharges + srv.govtFees,
          tax: 0
        }]);
      }
    }
  }, [searchParams, servicesCatalog]);

  // CRM Auto-fill lookup on typing phone number
  const handleMobileChange = async (e) => {
    const mobile = e.target.value.replace(/\D/g, '');
    setCustMobile(mobile);
    if (mobile.length === 10) {
      try {
        const res = await fetch(`/api/customers?mobile=${mobile}`);
        const data = await res.json();
        if (data.success && data.customers && data.customers.length > 0) {
          const cust = data.customers[0];
          setCustName(cust.name);
          setCustId(cust._id);
        }
      } catch (err) {
        console.error('Customer lookup error:', err);
      }
    } else {
      setCustId(null);
    }
  };

  const addBillItem = (srv = null) => {
    if (srv) {
      // If adding service from catalog
      setBillItems([...billItems, {
        serviceId: srv._id,
        name: srv.name,
        qty: 1,
        charges: srv.baseCharges + srv.govtFees,
        tax: 0
      }]);
    } else {
      // Custom custom service line item
      setBillItems([...billItems, {
        serviceId: null,
        name: '',
        qty: 1,
        charges: 0,
        tax: 0
      }]);
    }
  };

  const removeBillItem = (idx) => {
    setBillItems(billItems.filter((_, i) => i !== idx));
  };

  const updateBillItemField = (idx, field, val) => {
    setBillItems(billItems.map((item, i) => {
      if (i === idx) {
        const updated = { ...item, [field]: val };
        // If taxRate was updated, re-evaluate item tax value
        if (field === 'charges' && taxRate > 0) {
          updated.tax = Math.round((Number(val) * taxRate) / 100);
        }
        return updated;
      }
      return item;
    }));
  };

  // Re-evaluate taxes when GST rate changes
  useEffect(() => {
    setBillItems(prevItems => prevItems.map(item => ({
      ...item,
      tax: taxRate > 0 ? Math.round((Number(item.charges) * taxRate) / 100) : 0
    })));
  }, [taxRate]);

  // Billing calculations
  const subtotal = billItems.reduce((sum, item) => sum + (Number(item.charges) * Number(item.qty)), 0);
  const totalTax = billItems.reduce((sum, item) => sum + (Number(item.tax) * Number(item.qty)), 0);
  const total = subtotal + totalTax;

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!custName || !custMobile) {
      setFormError('Customer details are required.');
      return;
    }
    if (billItems.length === 0) {
      setFormError('Add at least one line item to generate bill.');
      return;
    }
    // Check for empty names in custom items
    if (billItems.some(i => !i.name.trim())) {
      setFormError('All item descriptions must be filled.');
      return;
    }

    const payload = {
      customerId: custId,
      customerName: custName,
      customerMobile: custMobile,
      items: billItems,
      paymentMethod,
      paymentStatus
    };

    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        // Refresh invoices
        fetchInvoices();
        triggerSync('billing-updated');
        triggerNotification('New Invoice Generated', `${custName} billed ₹${total}. Status: ${paymentStatus.toUpperCase()}`, 'revenue');

        // Set as active receipt for print popup modal
        setActiveReceipt(data.invoice);

        // Clear billing form states
        setCustName('');
        setCustMobile('');
        setCustId(null);
        setBillItems([]);
        setTaxRate(0);
        setActiveTab('logs');
      } else {
        setFormError(data.error || 'Failed to record invoice.');
      }
    } catch (err) {
      console.error('Invoice creation error:', err);
      setFormError('Network connection failed.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden print:p-0 print:m-0 print:h-auto">
      
      {/* Action Header (Hidden during Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Billing Center</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Generate retail invoices, track receipts, log taxes, and trigger instant print chits.</p>
        </div>

        {/* Tab triggers */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 text-xs font-bold rounded-lg cursor-pointer transition-all ${
              activeTab === 'logs' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-slate-100' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Transaction Logs
          </button>
          <button
            onClick={() => {
              setActiveTab('new');
              // Clear URL search params
              router.push('/dashboard/billing');
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg cursor-pointer transition-all ${
              activeTab === 'new' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-slate-100' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            New Invoice Builder
          </button>
        </div>
      </div>

      {/* Main Billing Body (Hidden during Print) */}
      <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 overflow-hidden flex flex-col gap-4 print:hidden">
        
        {activeTab === 'logs' ? (
          /* TAB 1: TRANSACTION INVOICES LOGS */
          <>
            <div className="relative shrink-0">
              <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                placeholder="Search transaction lists by Invoice ID, customer name, mobile..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  fetchInvoices(e.target.value);
                }}
              />
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
              {loading ? (
                <div className="flex flex-col gap-3 py-4 animate-pulse">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-16 bg-slate-50 dark:bg-slate-850 rounded-xl" />
                  ))}
                </div>
              ) : invoices.length === 0 ? (
                <div className="py-24 text-center text-slate-500 dark:text-slate-400 text-sm">
                  No billing transactions logged.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {invoices.map((inv) => (
                    <div
                      key={inv._id}
                      className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-slate-800 dark:text-slate-200">{inv.invoiceNumber}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            inv.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : 'bg-amber-50 text-amber-600 dark:bg-amber-950/20'
                          }`}>
                            {inv.paymentStatus.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                          <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> {inv.customerName}</span>
                          <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {inv.customerMobile}</span>
                          <span>{new Date(inv.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 ml-auto sm:ml-0">
                        <span className="text-base font-extrabold text-slate-800 dark:text-slate-100">₹{inv.total}</span>
                        <button
                          onClick={() => setActiveReceipt(inv)}
                          className="p-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                          title="Print Receipt"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* TAB 2: NEW INVOICE BUILDER FORM */
          <form onSubmit={handleGenerateInvoice} className="flex-1 flex flex-col gap-5 overflow-hidden text-left">
            
            {formError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-950/30 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold text-center shrink-0">
                {formError}
              </div>
            )}

            {/* Step 1: Customer info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Customer Mobile *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  placeholder="Type 10 digits to search or create..."
                  value={custMobile}
                  onChange={handleMobileChange}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Customer Name *</label>
                <input
                  type="text"
                  required
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  placeholder="e.g. Rahul Singh"
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                />
              </div>
            </div>

            {/* Step 2: Line items table */}
            <div className="flex-1 flex flex-col overflow-hidden gap-3">
              <div className="flex items-center justify-between shrink-0">
                <h3 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Bill Items</h3>
                <div className="flex items-center gap-2">
                  
                  {/* Select from catalog dropdown */}
                  <select
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:bg-slate-900 rounded-xl text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none max-w-xs"
                    defaultValue=""
                    onChange={(e) => {
                      const srv = servicesCatalog.find(s => s._id === e.target.value);
                      if (srv) addBillItem(srv);
                      e.target.value = ''; // Reset selection
                    }}
                  >
                    <option value="" disabled>Add from Services Catalog</option>
                    {servicesCatalog.map(s => (
                      <option key={s._id} value={s._id}>{s.name} (₹{s.baseCharges + s.govtFees})</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => addBillItem(null)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Custom Item</span>
                  </button>
                </div>
              </div>

              {/* Items scroll */}
              <div className="flex-1 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-2xl p-2.5 flex flex-col gap-2 min-h-0 bg-slate-50/30 dark:bg-slate-900/30">
                {billItems.length === 0 ? (
                  <div className="py-16 text-center text-xs text-slate-400">
                    No items added. Add services from the catalog or click Custom Item.
                  </div>
                ) : (
                  billItems.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-center bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-2.5 rounded-xl">
                      
                      {/* Desc input */}
                      <input
                        type="text"
                        required
                        className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent rounded-lg text-xs outline-none"
                        placeholder="Item Description (e.g. Document Print 10 pages)"
                        value={item.name}
                        onChange={(e) => updateBillItemField(idx, 'name', e.target.value)}
                      />

                      {/* Charges Rate */}
                      <div className="w-24 flex items-center gap-1.5 border border-slate-200 dark:border-slate-800 px-2 rounded-lg bg-transparent">
                        <span className="text-xs text-slate-400">₹</span>
                        <input
                          type="number"
                          required
                          className="w-full py-2 bg-transparent text-xs border-0 outline-none"
                          placeholder="Rate"
                          value={item.charges}
                          onChange={(e) => updateBillItemField(idx, 'charges', Number(e.target.value))}
                        />
                      </div>

                      {/* Quantity */}
                      <div className="w-16 flex items-center gap-1 border border-slate-200 dark:border-slate-800 px-2 rounded-lg bg-transparent">
                        <input
                          type="number"
                          required
                          className="w-full py-2 bg-transparent text-xs border-0 outline-none text-center"
                          placeholder="Qty"
                          value={item.qty}
                          onChange={(e) => updateBillItemField(idx, 'qty', Number(e.target.value))}
                        />
                      </div>

                      {/* Tax value log */}
                      {taxRate > 0 && (
                        <div className="text-[10px] text-slate-400 font-mono w-16">
                          GST: ₹{item.tax * item.qty}
                        </div>
                      )}

                      {/* Line total */}
                      <div className="w-20 font-bold text-xs text-slate-700 dark:text-slate-300 text-right pr-2">
                        ₹{(item.charges + item.tax) * item.qty}
                      </div>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => removeBillItem(idx)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Step 3: Tax and Payment settings */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 shrink-0 border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Add Taxes (GST %)</label>
                <select
                  className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:bg-slate-900 rounded-xl text-sm outline-none"
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value))}
                >
                  <option value={0}>No Tax (0%)</option>
                  <option value={5}>GST 5%</option>
                  <option value={12}>GST 12%</option>
                  <option value={18}>GST 18%</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Payment Method</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  {['cash', 'upi', 'bank_transfer'].map(method => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg cursor-pointer capitalize ${
                        paymentMethod === method ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      {method.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Payment Status</label>
                <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  {['paid', 'pending'].map(status => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setPaymentStatus(status)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg cursor-pointer capitalize ${
                        paymentStatus === status ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calculations breakdown and button */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0 border-t border-slate-100 dark:border-slate-800 pt-4 bg-slate-50/50 dark:bg-slate-900/50 p-4 rounded-2xl">
              <div className="flex flex-col gap-0.5 text-slate-600 dark:text-slate-400 text-xs">
                <span>Subtotal: ₹{subtotal}</span>
                {totalTax > 0 && <span>GST Taxes: ₹{totalTax}</span>}
                <span className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                  Total Bill Amount: ₹{total}
                </span>
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold hover:scale-105 active:scale-95 transition-all duration-150 rounded-xl text-sm flex items-center gap-2 cursor-pointer shadow-md shadow-sky-100 dark:shadow-none"
              >
                <CreditCard className="w-4 h-4" />
                <span>Record & Generate Invoice</span>
              </button>
            </div>

          </form>
        )}

      </div>

      {/* RETAIL RECEIPT PRINT OVERLAY POPUP */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 print:relative print:inset-auto print:bg-white print:p-0">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-slide-up print:border-none print:shadow-none print:rounded-none print:max-w-none">
            
            {/* Modal Controls (Hidden during Print) */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 print:hidden text-left">
              <div className="flex flex-col">
                <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Invoice Receipt Generated</span>
                <span className="text-[10px] text-slate-400">Ready to print or save PDF</span>
              </div>
              <button
                onClick={() => setActiveReceipt(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* PRINT CHIT LAYOUT (Direct printer feed target) */}
            <div id="receipt-chit-print" className="p-6 bg-white text-slate-900 flex flex-col gap-4 text-left overflow-y-auto max-h-[450px] print:max-h-none print:p-0">
              
              {/* Receipt Header logo */}
              <div className="flex flex-col items-center justify-center text-center pb-3 border-b border-dashed border-slate-300">
                <h2 className="font-black text-base tracking-tight text-slate-950">DEVSAMP DIGITAL SERVICE CENTER</h2>
                <p className="text-[9px] text-slate-500">Jan Seva Kendra & Cyber Cafe Management</p>
                <p className="text-[9px] text-slate-500">Contact: +91 98765 43210 | Delhi, India</p>
              </div>

              {/* Receipt details meta */}
              <div className="flex justify-between items-start text-[10px] text-slate-600 border-b border-slate-100 pb-2.5">
                <div className="flex flex-col gap-0.5">
                  <span><strong>Bill To:</strong> {activeReceipt.customerName}</span>
                  <span><strong>Mobile:</strong> {activeReceipt.customerMobile}</span>
                </div>
                <div className="flex flex-col gap-0.5 text-right">
                  <span><strong>Invoice:</strong> {activeReceipt.invoiceNumber}</span>
                  <span><strong>Date:</strong> {new Date(activeReceipt.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Line items list table */}
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold text-left">
                    <th className="pb-1.5 font-bold">Item Description</th>
                    <th className="pb-1.5 text-center font-bold w-12">Qty</th>
                    <th className="pb-1.5 text-right font-bold w-20">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeReceipt.items.map((item, idx) => (
                    <tr key={idx} className="text-slate-800">
                      <td className="py-2 pr-2 leading-tight">{item.name}</td>
                      <td className="py-2 text-center text-slate-600">{item.qty}</td>
                      <td className="py-2 text-right font-semibold">₹{(item.charges + item.tax) * item.qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Calculations tally */}
              <div className="border-t border-slate-200 pt-3 flex flex-col gap-1 items-end text-xs text-slate-700">
                <span>Subtotal: ₹{activeReceipt.subtotal}</span>
                {activeReceipt.tax > 0 && <span>GST Tax: ₹{activeReceipt.tax}</span>}
                <div className="w-full border-t border-dashed border-slate-200 my-1" />
                <span className="text-sm font-extrabold text-slate-950">
                  Net Paid: ₹{activeReceipt.total}
                </span>
                <span className="text-[9px] text-slate-400 capitalize">
                  Payment: {activeReceipt.paymentStatus.toUpperCase()} via {activeReceipt.paymentMethod.replace('_', ' ')}
                </span>
              </div>

              {/* Footer chit message */}
              <div className="flex flex-col items-center justify-center text-center mt-3 pt-3 border-t border-dashed border-slate-200 text-[9px] text-slate-400">
                <span className="font-semibold">Thank you for visiting!</span>
                <span>System generated receipt by DEVSAMP CYBER OS</span>
              </div>

            </div>

            {/* Modal Actions (Hidden during Print) */}
            <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex gap-3 print:hidden">
              <button
                onClick={() => setActiveReceipt(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handlePrint}
                className="flex-1 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-sky-100"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
