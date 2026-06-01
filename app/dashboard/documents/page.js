'use client';

import { useState, useEffect } from 'react';
import { Search, Upload, FileText, Download, Tag, Eye, Trash2, Plus, User, Phone } from 'lucide-react';
import { triggerSync, triggerNotification } from '@/lib/sync';

export default function DocumentVaultPage() {
  const [documents, setDocuments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState('all');

  // Upload modal states
  const [uploadOpen, setUploadOpen] = useState(false);
  const [custMobile, setCustMobile] = useState('');
  const [custName, setCustName] = useState('');
  const [custId, setCustId] = useState(null);
  const [docName, setDocName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [tagsInput, setTagsInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');

  // Preview state
  const [previewDoc, setPreviewDoc] = useState(null);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      if (data.success) {
        setDocuments(data.documents);
      }
    } catch (err) {
      console.error('Error fetching documents:', err);
    }
  };

  const fetchCustomers = async (mobile = '') => {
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
        console.error('CRM query error:', err);
      }
    } else {
      setCustId(null);
    }
  };

  useEffect(() => {
    fetchDocuments().then(() => setLoading(false));

    const handleSync = () => {
      fetchDocuments();
    };

    window.addEventListener('sync-action', handleSync);
    return () => window.removeEventListener('sync-action', handleSync);
  }, []);

  const handleMobileChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    setCustMobile(val);
    fetchCustomers(val);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setDocName(file.name.split('.')[0]); // Default doc name to file name without ext
    setFileType(file.type);
    setFileSize(file.size);

    // Convert file to Base64 dataURI
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedFile(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!custId) {
      setFormError('Customer profile must be registered or found first.');
      return;
    }
    if (!selectedFile) {
      setFormError('Please select a document file.');
      return;
    }

    setUploading(true);

    try {
      // 1. Upload to Cloudinary / Fallback Base64 endpoint
      const uploadRes = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file: selectedFile,
          name: docName,
          fileType
        })
      });

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.success) {
        setFormError(uploadData.error || 'File upload failed.');
        setUploading(false);
        return;
      }

      // 2. Save metadata in DB
      const metaRes = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: custId,
          name: docName,
          fileUrl: uploadData.fileUrl,
          cloudinaryId: uploadData.cloudinaryId,
          fileType,
          size: fileSize,
          tags: tagsInput.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
        })
      });

      if (metaRes.ok) {
        fetchDocuments();
        triggerSync('document-uploaded');
        triggerNotification('Document Uploaded', `Document "${docName}" saved in Customer Vault.`, 'service');

        // Reset
        setCustMobile('');
        setCustName('');
        setCustId(null);
        setDocName('');
        setSelectedFile(null);
        setSelectedFileName('');
        setTagsInput('');
        setUploadOpen(false);
      } else {
        const metaData = await metaRes.json();
        setFormError(metaData.error || 'Failed to save document metadata.');
      }
    } catch (err) {
      console.error('Upload submit error:', err);
      setFormError('Connection failed.');
    } finally {
      setUploading(false);
    }
  };

  // Compile tag filters list
  const allTagsSet = new Set(['all']);
  documents.forEach(doc => {
    doc.tags.forEach(t => allTagsSet.add(t));
  });
  const tagsList = Array.from(allTagsSet);

  // Filtered documents
  const filtered = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(search.toLowerCase());
    const matchesTag = activeTag === 'all' || doc.tags.includes(activeTag);
    return matchesSearch && matchesTag;
  });

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-[calc(100vh-8.5rem)] overflow-hidden">
      
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Document Vault</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Securely store, tag, preview, and download digital proofs and application forms.</p>
        </div>

        <button
          onClick={() => setUploadOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-bold rounded-xl text-sm transition-all duration-150 shadow-md shadow-sky-100 dark:shadow-none cursor-pointer w-fit"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Customer Proof</span>
        </button>
      </div>

      {/* Main vault split pane */}
      <div className="flex flex-1 gap-6 overflow-hidden min-h-0">
        
        {/* Left Side: Tag filters list */}
        <div className="w-48 shrink-0 flex flex-col gap-1.5 overflow-y-auto pr-1">
          <span className="font-bold text-[10px] text-slate-400 uppercase tracking-wider block mb-1 text-left px-2">Tags Categories</span>
          {tagsList.map(tag => {
            const isSel = activeTag === tag;
            return (
              <button
                key={tag}
                onClick={() => setActiveTag(tag)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold capitalize transition-all w-full text-left cursor-pointer ${
                  isSel
                    ? 'bg-sky-50 dark:bg-slate-800 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-slate-800 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-850 hover:text-slate-900'
                }`}
              >
                <Tag className={`w-3.5 h-3.5 ${isSel ? 'text-sky-500' : 'text-slate-400'}`} />
                <span>{tag}</span>
              </button>
            );
          })}
        </div>

        {/* Right Side: Grid list */}
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col gap-4 overflow-hidden">
          
          {/* Search bar */}
          <div className="relative shrink-0">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              placeholder="Search documents by filename..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Grid vault scroll */}
          <div className="flex-1 overflow-y-auto pr-1">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse py-2">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-36 bg-slate-100 dark:bg-slate-850 rounded-2xl" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-24 text-center text-slate-500 dark:text-slate-400 text-sm">
                No documents match the search or tag categorization filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-2">
                {filtered.map((doc) => {
                  const isImage = doc.fileType.startsWith('image/');
                  return (
                    <div
                      key={doc._id}
                      className="p-4 border border-slate-100 dark:border-slate-800 hover:border-sky-200 dark:hover:border-slate-700 bg-white dark:bg-slate-900 rounded-2xl flex flex-col justify-between gap-4 text-left transition-all hover:shadow-md"
                    >
                      {/* File Icon & Info details */}
                      <div className="flex gap-3">
                        <div className="p-3 bg-slate-50 dark:bg-slate-800 text-slate-400 rounded-xl shrink-0">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div className="flex flex-col gap-0.5 text-left min-w-0">
                          <h4 className="font-bold text-xs text-slate-850 dark:text-slate-200 truncate" title={doc.name}>
                            {doc.name}
                          </h4>
                          <span className="text-[10px] text-slate-400 uppercase">
                            {(doc.size / 1024).toFixed(1)} KB | {doc.fileType.split('/')[1]?.toUpperCase() || 'FILE'}
                          </span>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {doc.tags.map(t => (
                              <span key={t} className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[8px] font-bold rounded uppercase">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="flex-1 py-1.5 border border-slate-100 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview</span>
                        </button>
                        <a
                          href={doc.fileUrl}
                          download={doc.name}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-600 dark:bg-slate-800 dark:text-sky-400 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer text-center"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download</span>
                        </a>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Upload document Modal Drawer */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-3xl shadow-2xl p-6 flex flex-col gap-5 text-left relative overflow-hidden animate-slide-up">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Upload Customer Document</h3>
              <button 
                onClick={() => setUploadOpen(false)} 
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

            <form onSubmit={handleUploadSubmit} className="flex flex-col gap-4">
              
              {/* Customer Lookup */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Customer Mobile *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="Search phone number..."
                    value={custMobile}
                    onChange={handleMobileChange}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Customer Name *</label>
                  <input
                    type="text"
                    required
                    disabled={!!custId}
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none disabled:bg-slate-50 dark:disabled:bg-slate-800"
                    placeholder="Name autofills if found"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                  />
                </div>
              </div>

              {/* File Select */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Choose File *</label>
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 bg-slate-50/50 dark:bg-slate-900/50">
                  <Upload className="w-8 h-8 text-slate-450 shrink-0" />
                  <span className="text-xs text-slate-400 text-center">
                    {selectedFileName || 'Drag and drop or click to upload PDF/JPG/PNG'}
                  </span>
                  <input
                    type="file"
                    required
                    accept="image/*,application/pdf"
                    className="hidden"
                    id="fileVaultUpload"
                    onChange={handleFileChange}
                  />
                  <label
                    htmlFor="fileVaultUpload"
                    className="px-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold rounded-xl cursor-pointer hover:bg-slate-50 shadow-sm"
                  >
                    Select File
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Document Label *</label>
                  <input
                    type="text"
                    required
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. Passport Marksheet Copy"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <span>Tags Categories</span>
                    <span className="font-normal text-[10px] text-slate-450">(Commas)</span>
                  </label>
                  <input
                    type="text"
                    className="px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded-xl text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                    placeholder="e.g. pan, aadhaar, travel"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full mt-2 py-3 bg-sky-500 text-white font-bold hover:bg-sky-600 active:scale-95 disabled:opacity-50 transition-all rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-sky-100 dark:shadow-none"
              >
                {uploading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Upload Document</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Preview Document Overlay Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-[99] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slide-up">
            
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <div className="flex flex-col text-left">
                <span className="font-bold text-sm text-slate-800 dark:text-slate-200">{previewDoc.name}</span>
                <span className="text-[10px] text-slate-400 uppercase">Document Previewer</span>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Viewer viewport content */}
            <div className="flex-1 p-6 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-y-auto max-h-[500px]">
              {previewDoc.fileType.startsWith('image/') ? (
                <img
                  src={previewDoc.fileUrl}
                  alt={previewDoc.name}
                  className="max-w-full max-h-[400px] object-contain rounded-xl shadow-sm border border-slate-200 dark:border-slate-800"
                />
              ) : previewDoc.fileType === 'application/pdf' && previewDoc.fileUrl.startsWith('data:application/pdf') ? (
                /* PDF Base64 string embed fallback */
                <iframe
                  src={previewDoc.fileUrl}
                  title={previewDoc.name}
                  className="w-full h-[400px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : (
                /* Fallback preview details for non-embeddable types */
                <div className="p-12 text-center flex flex-col items-center justify-center gap-3 text-slate-400">
                  <FileText className="w-16 h-16 text-slate-200 dark:text-slate-800" />
                  <p className="text-sm font-semibold">Preview not supported directly in sandbox browser.</p>
                  <p className="text-xs">You can download the file to inspect the original PDF document safely.</p>
                  <a
                    href={previewDoc.fileUrl}
                    download={previewDoc.name}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 px-4 py-2 bg-sky-500 text-white text-xs font-bold rounded-xl shadow-sm"
                  >
                    Download File
                  </a>
                </div>
              )}
            </div>

            <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-5 py-2.5 bg-sky-500 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer"
              >
                Close Preview
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
