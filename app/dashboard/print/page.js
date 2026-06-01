'use client';

import { useState, useEffect } from 'react';
import { Printer, Scan, Scroll, Award, Plus, Minus, CreditCard, ShoppingCart } from 'lucide-react';
import { triggerSync, triggerNotification } from '@/lib/sync';

export default function PrintCenterPage() {
  const [bwCount, setBwCount] = useState(0);
  const [colorCount, setColorCount] = useState(0);
  const [xeroxCount, setXeroxCount] = useState(0);
  const [scanCount, setScanCount] = useState(0);
  const [laminationCount, setLaminationCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Daily totals
  const [dailyStats, setDailyStats] = useState({
    bw: 0,
    color: 0,
    xerox: 0,
    scan: 0,
    lamination: 0,
    revenue: 0
  });

  const basePrices = {
    bw: 5,
    color: 15,
    xerox: 3,
    scan: 10,
    lamination: 20
  };

  const fetchDailyPrintStats = async () => {
    try {
      const res = await fetch('/api/analytics');
      const data = await res.json();
      if (data.success && data.stats) {
        setDailyStats({
          bw: data.stats.printCount || 0, // Mock allocation for display
          color: Math.round(data.stats.printCount * 0.25) || 0,
          xerox: data.stats.xeroxCount || 0,
          scan: data.stats.scanCount || 0,
          lamination: data.stats.laminationCount || 0,
          revenue: Math.round(
            (data.stats.printCount * 5) + 
            (data.stats.xeroxCount * 3) + 
            (data.stats.scanCount * 10) + 
            (data.stats.laminationCount * 20)
          )
        });
      }
    } catch (err) {
      console.error('Error fetching print stats:', err);
    }
  };

  useEffect(() => {
    fetchDailyPrintStats();

    const handleSync = () => {
      fetchDailyPrintStats();
    };

    window.addEventListener('sync-action', handleSync);
    return () => window.removeEventListener('sync-action', handleSync);
  }, []);

  const totalBill = 
    (bwCount * basePrices.bw) + 
    (colorCount * basePrices.color) + 
    (xeroxCount * basePrices.xerox) + 
    (scanCount * basePrices.scan) + 
    (laminationCount * basePrices.lamination);

  const resetCounters = () => {
    setBwCount(0);
    setColorCount(0);
    setXeroxCount(0);
    setScanCount(0);
    setLaminationCount(0);
  };

  const handleQuickCheckout = async () => {
    if (totalBill === 0) return;
    setLoading(true);

    const items = [];
    if (bwCount > 0) items.push({ name: 'Black & White Print', qty: bwCount, charges: basePrices.bw, tax: 0 });
    if (colorCount > 0) items.push({ name: 'Color Print', qty: colorCount, charges: basePrices.color, tax: 0 });
    if (xeroxCount > 0) items.push({ name: 'Photocopy (Xerox)', qty: xeroxCount, charges: basePrices.xerox, tax: 0 });
    if (scanCount > 0) items.push({ name: 'Document Scanning', qty: scanCount, charges: basePrices.scan, tax: 0 });
    if (laminationCount > 0) items.push({ name: 'Lamination Service', qty: laminationCount, charges: basePrices.lamination, tax: 0 });

    const payload = {
      customerName: 'Walk-in Print Customer',
      customerMobile: '9999999999', // Default walk-in mock
      items,
      paymentMethod: 'cash',
      paymentStatus: 'paid'
    };

    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        // Trigger sound chirp or confetti locally if needed
        resetCounters();
        fetchDailyPrintStats();
        triggerSync('print-logged');
        triggerNotification('Walk-in Print Completed', `Quick print logged for ₹${totalBill} cash.`, 'revenue');
      } else {
        alert('Checkout failed.');
      }
    } catch (err) {
      console.error('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  const adjustValue = (getter, setter, amount) => {
    setter(prev => Math.max(0, prev + amount));
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden">
      
      {/* Action Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Print Center Counter</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Log retail black/white prints, scan pages, and process laminations with one click checkout.</p>
      </div>

      {/* Main content grid split */}
      <div className="flex flex-col lg:flex-row flex-1 gap-6 overflow-hidden min-h-0">
        
        {/* Left Side: Counter log sheet */}
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between overflow-hidden">
          
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            <h3 className="font-bold text-xs text-slate-400 uppercase tracking-wider text-left">Quantity Selection</h3>
            
            <div className="flex flex-col gap-3">
              
              {/* Card B&W */}
              <div className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-left">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Black & White Print</span>
                    <span className="text-xs text-slate-400">Rate: ₹5 per page</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => adjustValue(bwCount, setBwCount, -1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                  <span className="w-10 text-center font-bold text-sm text-slate-800 dark:text-slate-100">{bwCount}</span>
                  <button onClick={() => adjustValue(bwCount, setBwCount, 1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                  <button onClick={() => adjustValue(bwCount, setBwCount, 5)} className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold rounded-xl cursor-pointer">+5</button>
                </div>
              </div>

              {/* Card Color */}
              <div className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-left">
                  <div className="p-2.5 bg-sky-50 dark:bg-sky-950/20 rounded-xl text-sky-600">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Color Print</span>
                    <span className="text-xs text-slate-400">Rate: ₹15 per page</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => adjustValue(colorCount, setColorCount, -1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                  <span className="w-10 text-center font-bold text-sm text-slate-800 dark:text-slate-100">{colorCount}</span>
                  <button onClick={() => adjustValue(colorCount, setColorCount, 1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                  <button onClick={() => adjustValue(colorCount, setColorCount, 5)} className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold rounded-xl cursor-pointer">+5</button>
                </div>
              </div>

              {/* Card Xerox */}
              <div className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-left">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
                    <Scroll className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Photocopy (Xerox)</span>
                    <span className="text-xs text-slate-400">Rate: ₹3 per page</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => adjustValue(xeroxCount, setXeroxCount, -1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                  <span className="w-10 text-center font-bold text-sm text-slate-800 dark:text-slate-100">{xeroxCount}</span>
                  <button onClick={() => adjustValue(xeroxCount, setXeroxCount, 1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                  <button onClick={() => adjustValue(xeroxCount, setXeroxCount, 5)} className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold rounded-xl cursor-pointer">+5</button>
                </div>
              </div>

              {/* Card Scan */}
              <div className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-left">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
                    <Scan className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Document Scanning</span>
                    <span className="text-xs text-slate-400">Rate: ₹10 per page</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => adjustValue(scanCount, setScanCount, -1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                  <span className="w-10 text-center font-bold text-sm text-slate-800 dark:text-slate-100">{scanCount}</span>
                  <button onClick={() => adjustValue(scanCount, setScanCount, 1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                  <button onClick={() => adjustValue(scanCount, setScanCount, 5)} className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold rounded-xl cursor-pointer">+5</button>
                </div>
              </div>

              {/* Card Lamination */}
              <div className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-left">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Lamination</span>
                    <span className="text-xs text-slate-400">Rate: ₹20 per card</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => adjustValue(laminationCount, setLaminationCount, -1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                  <span className="w-10 text-center font-bold text-sm text-slate-800 dark:text-slate-100">{laminationCount}</span>
                  <button onClick={() => adjustValue(laminationCount, setLaminationCount, 1)} className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                  <button onClick={() => adjustValue(laminationCount, setLaminationCount, 5)} className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold rounded-xl cursor-pointer">+5</button>
                </div>
              </div>

            </div>
          </div>

          {/* Quick Cash Checkout actions footer */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5 flex items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900/50 p-4 -mx-6 -mb-6 rounded-b-3xl">
            <div className="flex flex-col text-left">
              <span className="text-xs text-slate-400">Checkout Bill Amount</span>
              <span className="text-xl font-black text-slate-800 dark:text-slate-100">₹{totalBill}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={resetCounters}
                className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 font-semibold text-sm hover:bg-slate-100/50 cursor-pointer"
              >
                Reset
              </button>
              <button
                onClick={handleQuickCheckout}
                disabled={loading || totalBill === 0}
                className="px-6 py-3 bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-bold hover:scale-105 active:scale-95 transition-all rounded-xl text-sm flex items-center gap-2 cursor-pointer shadow-md shadow-sky-100 dark:shadow-none"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Quick Cash Checkout</span>
              </button>
            </div>
          </div>

        </div>

        {/* Right Side: Daily statistics summary */}
        <div className="w-80 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col gap-5 overflow-y-auto">
          
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 text-left">
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Today&apos;s Print Volume</h3>
            <span className="text-[10px] text-sky-500 font-semibold uppercase">Daily Print Stats</span>
          </div>

          {/* Stats item listing */}
          <div className="flex flex-col gap-4 text-xs">
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-2"><Printer className="w-4 h-4 text-slate-400" /> B&W Prints</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">{dailyStats.bw} pages</span>
            </div>
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-2"><Printer className="w-4 h-4 text-sky-400" /> Color Prints</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">{dailyStats.color} pages</span>
            </div>
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-2"><Scroll className="w-4 h-4 text-slate-400" /> Xerox Copies</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">{dailyStats.xerox} pages</span>
            </div>
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-2"><Scan className="w-4 h-4 text-slate-400" /> Scanned Docs</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">{dailyStats.scan} units</span>
            </div>
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-2"><Award className="w-4 h-4 text-slate-400" /> Lamination</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">{dailyStats.lamination} units</span>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-between items-center text-sm font-bold text-slate-800 dark:text-slate-100">
              <span>Total Revenue</span>
              <span className="text-base text-sky-500 font-extrabold">₹{dailyStats.revenue}</span>
            </div>
          </div>

          <div className="p-3.5 border border-sky-100 dark:border-slate-800 bg-sky-50/20 dark:bg-slate-900/50 rounded-2xl flex flex-col gap-1 text-[11px] text-slate-500 dark:text-slate-400 text-left leading-normal">
            <span className="font-bold text-sky-700 dark:text-sky-400">Walk-in Checkout Help</span>
            <span>Quick cash checkout registers a transaction instantly under &ldquo;Walk-in Print Customer&rdquo; and clears the payment. Perfect for busy digital counters.</span>
          </div>

        </div>

      </div>

    </div>
  );
}
