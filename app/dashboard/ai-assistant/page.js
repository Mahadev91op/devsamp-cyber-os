'use client';

import { useState } from 'react';
import { Bot, Search, FileText, CheckSquare, Sparkles, HelpCircle, Compass, ListChecks } from 'lucide-react';

export default function AIAssistantPage() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleAskAI = async (queryText) => {
    const finalQuery = queryText || prompt;
    if (!finalQuery.trim()) return;

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: finalQuery })
      });
      const data = await res.json();
      if (data.success) {
        setResult(data);
      }
    } catch (err) {
      console.error('AI query error:', err);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    { title: 'Passport Documents', query: 'Passport Documents Checklist' },
    { title: 'PAN Card Correction', query: 'PAN Card correction details' },
    { title: 'Aadhaar Address Update', query: 'Aadhaar Card Update address requirements' },
    { title: 'Income Certificate', query: 'Income Certificate steps' },
    { title: 'Caste Certificate SC/ST', query: 'Caste Certificate rules' },
    { title: 'NSP Scholarship Portal', query: 'Scholarship required documents' },
  ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden">
      
      {/* Action Header */}
      <div className="text-left shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">AI Document Assistant</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Instantly query document checklists, application pipelines, and guidelines for citizen portals.</p>
      </div>

      {/* Main split viewport */}
      <div className="flex flex-col md:flex-row flex-1 gap-6 overflow-hidden min-h-0">
        
        {/* Left Side: Query Center */}
        <div className="w-full md:w-96 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col gap-5 overflow-hidden">
          
          <div className="flex flex-col gap-2 text-left">
            <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <Bot className="w-4 h-4 text-sky-500" />
              <span>Query Console</span>
            </h3>
            <p className="text-[11px] text-slate-400 leading-normal">Type a service query or select a quick shortcut card below to fetch operational guidance.</p>
          </div>

          {/* Prompt search box */}
          <div className="flex flex-col gap-2 shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                className="w-full pl-9 pr-4 py-3 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                placeholder="Ask e.g. Passport requirements..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAskAI();
                }}
              />
            </div>
            <button
              onClick={() => handleAskAI()}
              disabled={loading || !prompt.trim()}
              className="w-full py-2.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI Assistant</span>
            </button>
          </div>

          {/* Quick Shortcuts */}
          <div className="flex-1 overflow-y-auto pr-1">
            <span className="font-bold text-[10px] text-slate-400 uppercase tracking-wider block mb-2 text-left">Quick Action Cards</span>
            <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
              {quickPrompts.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAskAI(q.query)}
                  className="p-3 border border-slate-100 dark:border-slate-850 hover:border-sky-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-900 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-350 hover:shadow-sm transition-all cursor-pointer"
                >
                  {q.title}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Right Side: Response guidelines Sheet */}
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col overflow-hidden text-left relative">
          
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-slate-400 font-semibold animate-pulse">Analyzing citizen portals database guidelines...</span>
            </div>
          ) : !result ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 p-6">
              <Bot className="w-16 h-16 mb-4 text-slate-200 dark:text-slate-800" />
              <h4 className="font-bold text-base text-slate-600 dark:text-slate-300">AI Assistant Idle</h4>
              <p className="text-xs max-w-sm mt-1 leading-normal">Submit a query or click one of the quick action shortcut cards to check required documents and application steps.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-6 overflow-y-auto pr-1">
              
              {/* Document Header name */}
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h2 className="text-lg font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-sky-500" />
                  <span>{result.title}</span>
                </h2>
              </div>

              {/* Grid content split: Checklist vs Steps */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Left col: Required documents Checklist */}
                <div className="flex flex-col gap-3">
                  <h3 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1.5"><ListChecks className="w-4 h-4" /> Required Document Checklist</h3>
                  <div className="flex flex-col gap-2">
                    {result.documents.map((doc, idx) => (
                      <div key={idx} className="flex gap-2.5 items-start bg-slate-50/50 dark:bg-slate-900/50 p-3 border border-slate-100 dark:border-slate-850 rounded-xl">
                        <CheckSquare className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                        <span className="text-xs text-slate-700 dark:text-slate-300 leading-normal">{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right col: Timeline steps */}
                <div className="flex flex-col gap-3">
                  <h3 className="font-bold text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1.5"><Compass className="w-4 h-4" /> Application Processing Steps</h3>
                  <div className="relative border-l border-slate-100 dark:border-slate-800 ml-2.5 pl-6 flex flex-col gap-4">
                    {result.steps.map((step, idx) => (
                      <div key={idx} className="relative text-left">
                        <span className="absolute -left-[31px] top-0.5 w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-white dark:ring-slate-900" />
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-sky-500 uppercase">Step {idx + 1}</span>
                          <span className="text-xs text-slate-700 dark:text-slate-350 leading-relaxed mt-0.5">{step}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Recommendation Tips Box */}
              <div className="p-4 border border-sky-100 dark:border-slate-850 bg-sky-50/20 dark:bg-slate-900/50 rounded-2xl flex gap-3 text-xs text-left">
                <HelpCircle className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1 text-sky-700 dark:text-sky-400">
                  <span className="font-bold uppercase tracking-wider text-[10px]">Smart Recommendation Tips</span>
                  <p className="text-slate-500 dark:text-slate-400 leading-normal">{result.tips}</p>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
