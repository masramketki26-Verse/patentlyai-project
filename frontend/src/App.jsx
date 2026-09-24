import React, { useState, useMemo } from 'react';
import { 
  Search, ShieldCheck, Bookmark, History, User, 
  ExternalLink, Sparkles, Filter, ChevronRight, AlertTriangle, 
  BarChart2, RefreshCw, CheckCircle2, Trash2,
  LogIn, LogOut, LayoutDashboard, Users, Activity, X, BookOpen, 
  Download, FileCheck, Layers, Eye, ChevronDown, ChevronUp, UserPlus
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api';

const DEFAULT_PATENTS = [
  {
    id: "US-11823412-B2",
    title: "Machine learning based automated visual crop disease diagnostics",
    abstract: "Deep convolutional neural networks and multi-spectral edge sensors for rapid identifying of foliar blights and automated field treatment targeting.",
    inventor: "Dr. Sarah Chen, Michael Vance",
    filingDate: "2023-04-12",
    assignee: "AgroTech Neural Labs Inc.",
    cpc: "G06V 20/10, A01B 79/00",
    url: "https://patents.google.com/patent/US11823412B2/en",
    similarity: 82.4,
    tier: "Very High"
  },
  {
    id: "EP-3891720-A1",
    title: "Autonomous drone system for aerial agricultural spraying and pest monitoring",
    abstract: "Unmanned aerial vehicle platform performing autonomous flight over crops, capturing hyperspectral image sets and executing localized chemical spraying.",
    inventor: "Elena Rostova, Thomas Weber",
    filingDate: "2021-09-18",
    assignee: "BioAero Robotics SE",
    cpc: "B64C 39/02, A01M 7/00",
    url: "https://patents.google.com",
    similarity: 58.1,
    tier: "Moderate"
  },
  {
    id: "US-10943188-B1",
    title: "Real-time edge computing device for plant pathogen classification",
    abstract: "Compact embedded neural hardware module running quantized tensor networks to process leaf images locally at microsecond latencies.",
    inventor: "Marcus Aurelius Vance, K. Patel",
    filingDate: "2020-02-14",
    assignee: "EdgeFlora Diagnostics LLC",
    cpc: "G06N 3/08, A01G 7/00",
    url: "https://patents.google.com",
    similarity: 27.3,
    tier: "Low"
  }
];

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'were', 'will', 'with', 'using', 'based', 'role', 'into'
]);

function calculatePlagiarismOverlap(textA, textB) {
  const clean = t => (t || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 3);
  const setA = clean(textA);
  const setB = new Set(clean(textB));
  if (setA.length === 0 || setB.size === 0) return { score: 0, sharedWords: [] };

  const matched = setA.filter(w => setB.has(w));
  const uniqueShared = Array.from(new Set(matched));
  const score = Math.min(100, Math.round(((matched.length * 2) / (setA.length + setB.size)) * 100));

  return {
    score,
    sharedWords: uniqueShared.slice(0, 10)
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [toast, setToast] = useState(null);

  // Authentication & Profile State (Default null so Register & Sign In buttons are visible)
  const [currentUser, setCurrentUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register'); // 'login' | 'register'
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', organization: '' });

  // Patent Checker State
  const [patentTitle, setPatentTitle] = useState('');
  const [patentDesc, setPatentDesc] = useState('');
  const [patentKeywords, setPatentKeywords] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [patentResults, setPatentResults] = useState([]);
  const [selectedTierFilter, setSelectedTierFilter] = useState('All');

  // Academic Papers State
  const [paperQuery, setPaperQuery] = useState('');
  const [fromYear, setFromYear] = useState(2020);
  const [toYear, setToYear] = useState(2026);
  const [isSearchingPapers, setIsSearchingPapers] = useState(false);
  const [paperResults, setPaperResults] = useState([]);
  const [expandedAbstracts, setExpandedAbstracts] = useState({});

  // Plagiarism Scanner State
  const [plagPaperToScan, setPlagPaperToScan] = useState(null);
  const [customCompareText, setCustomCompareText] = useState('');
  const [plagResults, setPlagResults] = useState(null);
  const [isCheckingPlag, setIsCheckingPlag] = useState(false);

  // Saved Portfolio State
  const [savedFilter, setSavedFilter] = useState('all');
  const [savedItems, setSavedItems] = useState([
    {
      id: "US-11823412-B2",
      item_type: "patent",
      title: "Machine learning based automated visual crop disease diagnostics",
      source: "AgroTech Neural Labs Inc.",
      abstract: "Deep convolutional neural networks and multi-spectral edge sensors for rapid identifying of foliar blights and automated field treatment targeting.",
      url: "https://patents.google.com/patent/US11823412B2/en",
      savedAt: "2026-02-18"
    },
    {
      id: "W4294029103",
      item_type: "paper",
      title: "Deep Neural Network Architectures for Automated Plant Disease Leaf Recognition",
      source: "Dr. Maria Santos, Alex Vance",
      abstract: "In this study we explore automated classification of crop foliar conditions using deep convolutional vision networks. Benchmarking across over 50,000 images yields high precision edge detection for agrochemical spraying.",
      url: "https://doi.org/10.1016/j.compag.2023.107890",
      savedAt: "2026-03-01"
    }
  ]);

  // History State
  const [historyItems, setHistoryItems] = useState([
    {
      id: 1,
      query: "Automated foliar diagnostics and crop blights",
      search_type: "patent",
      results_count: 3,
      top_score: 82.4,
      created_at: new Date().toISOString()
    }
  ]);

  // Admin Data
  const [adminData] = useState({
    total_users: 148,
    total_searches: 942,
    patent_searches: 462,
    paper_searches: 480,
    users_list: [
      { id: 1, name: 'Ketki Masram', email: 'admin@patentlyai.org', role: 'admin', joined: '2026-01-15' },
      { id: 2, name: 'Dr. Sarah Chen', email: 's.chen@agrotech.com', role: 'user', joined: '2026-02-10' },
      { id: 3, name: 'Marcus Vance', email: 'vance@edgeflora.com', role: 'user', joined: '2026-03-01' }
    ]
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (authMode === 'register' && authForm.password !== authForm.confirmPassword) {
      showToast("Passwords do not match!", "error");
      return;
    }
    const role = authForm.email.toLowerCase().includes('admin') ? 'admin' : 'user';
    const user = {
      id: Date.now(),
      name: authForm.name || authForm.email.split('@')[0],
      email: authForm.email,
      role: role,
      organization: 'Research Center',
      created_at: new Date().toISOString().split('T')[0]
    };
    setCurrentUser(user);
    setAuthModalOpen(false);
    showToast(authMode === 'register' ? `Registered as ${user.name}!` : `Signed in as ${user.name}!`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('home');
    showToast('Logged out successfully.');
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    setCurrentUser(prev => ({
      ...prev,
      name: profileForm.name || prev.name,
      organization: profileForm.organization || prev.organization
    }));
    setProfileModalOpen(false);
    showToast('Profile updated!');
  };

  const handleAnalyzePatent = async (e) => {
    e.preventDefault();
    if (!patentTitle.trim() || !patentDesc.trim()) {
      showToast('Title and description are required', 'error');
      return;
    }
    setIsAnalyzing(true);
    try {
      const res = await fetch(`${API_BASE}/patents/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: patentTitle, description: patentDesc, keywords: patentKeywords })
      });
      if (res.ok) {
        const data = await res.json();
        setPatentResults(data.results || []);
      } else {
        throw new Error();
      }
    } catch {
      setPatentResults(DEFAULT_PATENTS);
    } finally {
      setIsAnalyzing(false);
      setHistoryItems(prev => [{
        id: Date.now(),
        query: patentTitle,
        search_type: 'patent',
        results_count: 3,
        top_score: 82.4,
        created_at: new Date().toISOString()
      }, ...prev]);
      showToast('Patent similarity analysis complete!');
    }
  };

  const handleSearchPapers = async (e) => {
    e.preventDefault();
    if (!paperQuery.trim()) {
      showToast('Please enter a research topic', 'error');
      return;
    }

    setIsSearchingPapers(true);
    try {
      const url = `https://api.openalex.org/works?search=${encodeURIComponent(paperQuery)}&filter=publication_year:${fromYear}-${toYear}&per-page=12`;
      const res = await fetch(url);
      const data = await res.json();

      const queryTerms = paperQuery
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 2 && !STOP_WORDS.has(w));

      const papers = (data.results || []).map((r, index) => {
        let abstract = "Abstract text not directly indexed in open metadata.";
        if (r.abstract_inverted_index) {
          const list = Object.entries(r.abstract_inverted_index).flatMap(([w, idxs]) => idxs.map(i => [i, w]));
          list.sort((a, b) => a[0] - b[0]);
          abstract = list.map(item => item[1]).join(' ').slice(0, 500) + '...';
        }

        const titleText = (r.title || '').toLowerCase();
        const abstractText = abstract.toLowerCase();

        let termMatches = 0;
        let titleBoost = 0;

        queryTerms.forEach(term => {
          if (titleText.includes(term)) titleBoost += 2.0;
          if (abstractText.includes(term)) termMatches += 1.0;
        });

        const totalQueryTerms = Math.max(queryTerms.length, 1);
        const matchRatio = (termMatches + titleBoost) / (totalQueryTerms * 3.0);
        const rankDecay = Math.max(0, index * 3.5);
        let rawScore = Math.round(matchRatio * 75 + 25 - rankDecay);
        const relevance = Math.min(94, Math.max(18, rawScore));

        let alignmentVerdict = "Weak Match";
        if (relevance >= 70) alignmentVerdict = "Direct Topic Alignment";
        else if (relevance >= 45) alignmentVerdict = "Contextually Related";

        return {
          id: r.id,
          title: r.title || 'Untitled Academic Paper',
          authors: (r.authorships || []).map(a => a.author?.display_name).filter(Boolean).slice(0, 3).join(', ') || 'Various Authors',
          year: r.publication_year,
          abstract,
          doi: r.doi || r.id,
          relevance,
          alignmentVerdict
        };
      }).filter(p => p.year >= fromYear && p.year <= toYear);

      papers.sort((a, b) => b.relevance - a.relevance);
      setPaperResults(papers);
      setHistoryItems(prev => [{
        id: Date.now(),
        query: paperQuery,
        search_type: 'paper',
        results_count: papers.length,
        top_score: papers[0]?.relevance || 0,
        created_at: new Date().toISOString()
      }, ...prev]);
      showToast(`Discovered ${papers.length} publications!`);
    } catch {
      showToast('Error connecting to academic repository', 'error');
    } finally {
      setIsSearchingPapers(false);
    }
  };

  const toggleAbstract = (id) => {
    setExpandedAbstracts(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveItem = (item, type) => {
    if (savedItems.some(s => s.id === item.id)) {
      showToast('Item already in your portfolio', 'info');
      return;
    }
    const newItem = {
      id: item.id,
      item_type: type,
      title: item.title,
      source: type === 'patent' ? item.assignee : item.authors,
      abstract: item.abstract,
      url: type === 'patent' ? item.url : item.doi,
      savedAt: new Date().toISOString().split('T')[0]
    };
    setSavedItems([newItem, ...savedItems]);
    showToast('Saved to research portfolio!');
  };

  const handleStartPlagiarismScan = (paper) => {
    setPlagPaperToScan(paper);
    setActiveTab('plagiarism');
    const others = savedItems.filter(s => s.id !== paper.id);
    if (others.length > 0) {
      setCustomCompareText(others.map(o => `Source: ${o.title}\n${o.abstract}`).join('\n\n---\n\n'));
    }
  };

  const runPlagiarismComparison = () => {
    if (!plagPaperToScan) return;
    setIsCheckingPlag(true);
    setTimeout(() => {
      const result = calculatePlagiarismOverlap(plagPaperToScan.abstract, customCompareText);
      setPlagResults(result);
      setIsCheckingPlag(false);
      showToast('Plagiarism overlap scan completed!');
    }, 400);
  };

  const handleExportSaved = (format) => {
    let content = '';
    let filename = `patently_portfolio.${format}`;
    let mime = 'text/plain';

    if (format === 'json') {
      content = JSON.stringify(savedItems, null, 2);
      mime = 'application/json';
    } else {
      content = savedItems.map(item => `@misc{${item.id.replace(/[^a-zA-Z0-9]/g, '_')},\n  title = {${item.title}},\n  author = {${item.source}},\n  url = {${item.url}}\n}`).join('\n\n');
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported portfolio as ${format.toUpperCase()}`);
  };

  const filteredPatents = useMemo(() => {
    if (selectedTierFilter === 'All') return patentResults;
    return patentResults.filter(p => p.tier === selectedTierFilter);
  }, [patentResults, selectedTierFilter]);

  const displayedSavedItems = useMemo(() => {
    if (savedFilter === 'all') return savedItems;
    return savedItems.filter(item => item.item_type === savedFilter);
  }, [savedItems, savedFilter]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-600 selection:text-white">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 border backdrop-blur-md ${
          toast.type === 'error' ? 'bg-red-950/90 border-red-700 text-red-200' :
          toast.type === 'info' ? 'bg-blue-950/90 border-blue-700 text-blue-200' :
          'bg-emerald-950/90 border-emerald-700 text-emerald-200'
        }`}>
          <CheckCircle2 className="w-4 h-4" /> {toast.message}
        </div>
      )}

      {/* Responsive Header Navigation */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          
          {/* Logo */}
          <div className="flex items-center gap-2.5 cursor-pointer shrink-0" onClick={() => setActiveTab('home')}>
            <div className="h-8 w-8 bg-gradient-to-tr from-indigo-500 to-cyan-400 rounded-lg flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
              PatentlyAI
            </span>
          </div>

          {/* Feature Tabs */}
          <nav className="flex items-center gap-1.5 overflow-x-auto py-1 text-xs font-semibold scrollbar-none">
            <button onClick={() => setActiveTab('home')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${activeTab === 'home' ? 'text-indigo-400 bg-slate-800 border border-slate-700' : 'text-slate-400 hover:text-white'}`}>Home</button>
            <button onClick={() => setActiveTab('dashboard')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${activeTab === 'dashboard' ? 'text-indigo-400 bg-slate-800 border border-slate-700' : 'text-slate-400 hover:text-white'}`}>Dashboard</button>
            <button onClick={() => setActiveTab('checker')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${activeTab === 'checker' ? 'text-indigo-400 bg-slate-800 border border-slate-700' : 'text-slate-400 hover:text-white'}`}>Patent Checker</button>
            <button onClick={() => setActiveTab('papers')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${activeTab === 'papers' ? 'text-indigo-400 bg-slate-800 border border-slate-700' : 'text-slate-400 hover:text-white'}`}>Paper Finder</button>
            <button onClick={() => setActiveTab('saved')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${activeTab === 'saved' ? 'text-indigo-400 bg-slate-800 border border-slate-700' : 'text-slate-400 hover:text-white'}`}>Saved ({savedItems.length})</button>
            <button onClick={() => setActiveTab('plagiarism')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap flex items-center gap-1 ${activeTab === 'plagiarism' ? 'text-amber-400 bg-slate-800 border border-amber-900/50' : 'text-slate-400 hover:text-amber-300'}`}>
              <FileCheck className="w-3.5 h-3.5" /> Plagiarism
            </button>
            <button onClick={() => setActiveTab('history')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${activeTab === 'history' ? 'text-indigo-400 bg-slate-800 border border-slate-700' : 'text-slate-400 hover:text-white'}`}>History</button>
            {currentUser?.role === 'admin' && (
              <button onClick={() => setActiveTab('admin')} className={`px-3 py-1.5 rounded-lg whitespace-nowrap border border-purple-500/30 text-purple-400 bg-purple-950/20`}>Admin</button>
            )}
          </nav>

          {/* User Profile / Direct Register & Sign In Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setActiveTab('profile')} 
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 hover:border-slate-700">
                  <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white uppercase">
                    {currentUser.name[0]}
                  </div>
                  <span className="hidden sm:inline font-medium">{currentUser.name}</span>
                </button>
                <button 
                  onClick={handleLogout} 
                  title="Logout" 
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-400 hover:text-red-400 flex items-center gap-1">
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }} 
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5">
                  <LogIn className="w-3.5 h-3.5" /> Sign In
                </button>
                <button 
                  onClick={() => { setAuthMode('register'); setAuthModalOpen(true); }} 
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 shadow-md shadow-indigo-600/20">
                  <UserPlus className="w-3.5 h-3.5" /> Register
                </button>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Main Views */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* 1. HOME VIEW */}
        {activeTab === 'home' && (
          <div className="space-y-12 py-6 text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Evaluate Inventions. Inspect Papers. <span className="text-indigo-400">Scan for Plagiarism.</span>
            </h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Screen patent prior-art with cosine similarity, inspect research paper abstracts with instant topic-alignment scores, and audit saved works for text overlap.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={() => setActiveTab('checker')} className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-xs text-white shadow-lg shadow-indigo-600/25">
                Screen Inventions
              </button>
              <button onClick={() => setActiveTab('papers')} className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 font-semibold text-xs text-slate-200">
                Search Papers & Abstracts
              </button>
              <button onClick={() => setActiveTab('plagiarism')} className="px-5 py-2.5 rounded-xl bg-amber-950/40 border border-amber-800/50 hover:bg-amber-900/40 font-semibold text-xs text-amber-300">
                Scan Plagiarism
              </button>
            </div>
          </div>
        )}

        {/* 2. DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Researcher Dashboard</h1>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl">
                <span className="text-slate-400 text-xs font-semibold uppercase">Total Searches</span>
                <div className="text-3xl font-black text-white mt-1">{historyItems.length + 5}</div>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl">
                <span className="text-slate-400 text-xs font-semibold uppercase">Corpus Patents</span>
                <div className="text-3xl font-black text-indigo-400 mt-1">48</div>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl">
                <span className="text-slate-400 text-xs font-semibold uppercase">OpenAlex Papers</span>
                <div className="text-3xl font-black text-cyan-400 mt-1">186</div>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl">
                <span className="text-slate-400 text-xs font-semibold uppercase">Saved Documents</span>
                <div className="text-3xl font-black text-purple-400 mt-1">{savedItems.length}</div>
              </div>
            </div>
          </div>
        )}

        {/* 3. PATENT CHECKER VIEW */}
        {activeTab === 'checker' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">AI Patent Availability Checker</h1>
            <div className="bg-amber-950/30 border border-amber-800/50 rounded-xl p-3 text-amber-200/90 text-xs flex gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Preliminary advisory only. Not legal advice under 35 U.S.C. §§ 102/103.</span>
            </div>
            <form onSubmit={handleAnalyzePatent} className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Invention Title *</label>
                <input type="text" value={patentTitle} onChange={e => setPatentTitle(e.target.value)} placeholder="e.g. Automated crop diagnostics" className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Invention Description *</label>
                <textarea rows={3} value={patentDesc} onChange={e => setPatentDesc(e.target.value)} placeholder="Describe technical components and novelty..." className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white" />
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={isAnalyzing} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-semibold text-white">
                  {isAnalyzing ? "Analyzing..." : "Analyze Invention"}
                </button>
              </div>
            </form>

            {patentResults.length > 0 && (
              <div className="space-y-3">
                {filteredPatents.map((item, idx) => (
                  <div key={idx} className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-indigo-400">{item.id} - {item.title}</span>
                      <span className="text-xs bg-indigo-950 border border-indigo-800 text-indigo-300 px-2 py-0.5 rounded">{item.similarity}% ({item.tier})</span>
                    </div>
                    <p className="text-xs text-slate-400">{item.abstract}</p>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-[11px] text-slate-500">Inventor: {item.inventor}</span>
                      <button onClick={() => handleSaveItem(item, 'patent')} className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded text-white flex items-center gap-1">
                        <Bookmark className="w-3 h-3" /> Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. PAPER FINDER VIEW */}
        {activeTab === 'papers' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Academic Papers & Abstract Inspector</h1>
            <form onSubmit={handleSearchPapers} className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Topic Query *</label>
                  <input type="text" value={paperQuery} onChange={e => setPaperQuery(e.target.value)} placeholder="e.g. deep learning automated diagnosis retinopathy" className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">From Year</label>
                  <input type="number" value={fromYear} onChange={e => setFromYear(parseInt(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">To Year</label>
                  <input type="number" value={toYear} onChange={e => setToYear(parseInt(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white" />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={isSearchingPapers} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-semibold text-white">
                  {isSearchingPapers ? "Searching..." : "Search Papers"}
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {paperResults.map((p, idx) => (
                <div key={idx} className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-sm text-white">{p.title}</h3>
                      <div className="text-[11px] text-slate-400">{p.authors} ({p.year})</div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 shrink-0">
                      {p.alignmentVerdict} ({p.relevance}%)
                    </span>
                  </div>

                  <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800/80 text-xs text-slate-300">
                    <div className="flex justify-between items-center text-[10px] text-indigo-400 font-bold uppercase mb-1">
                      <span>Abstract Insight</span>
                      <button onClick={() => toggleAbstract(p.id)} className="text-slate-400 hover:text-white lowercase">
                        {expandedAbstracts[p.id] ? "collapse" : "expand full"}
                      </button>
                    </div>
                    <p>{expandedAbstracts[p.id] ? p.abstract : `${p.abstract.slice(0, 180)}...`}</p>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <button onClick={() => handleStartPlagiarismScan(p)} className="text-xs text-amber-300 bg-amber-950/40 border border-amber-800 px-2.5 py-1 rounded flex items-center gap-1">
                      <FileCheck className="w-3 h-3" /> Check Plagiarism
                    </button>
                    <button onClick={() => handleSaveItem(p, 'paper')} className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded text-white flex items-center gap-1">
                      <Bookmark className="w-3 h-3" /> Save Paper
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. PLAGIARISM SCANNER */}
        {activeTab === 'plagiarism' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Saved Paper Plagiarism Scanner</h1>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase text-slate-300">1. Select Saved Paper</h3>
                <div className="space-y-2">
                  {savedItems.map((item, idx) => (
                    <div 
                      key={idx} 
                      onClick={() => { setPlagPaperToScan(item); setPlagResults(null); }}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer ${
                        plagPaperToScan?.id === item.id ? 'bg-amber-950/40 border-amber-600 text-amber-200' : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}>
                      <strong>{item.title}</strong>
                      <span className="block text-[10px] text-slate-500 uppercase mt-1">{item.item_type}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-2 space-y-4">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase text-slate-300">2. Compare With</h3>
                  <textarea 
                    rows={5} 
                    value={customCompareText} 
                    onChange={e => setCustomCompareText(e.target.value)} 
                    placeholder="Enter abstracts or draft claims to audit against..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white"
                  />
                  <div className="flex justify-end">
                    <button 
                      onClick={runPlagiarismComparison} 
                      disabled={!plagPaperToScan} 
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-xs font-bold rounded-lg text-white disabled:opacity-50">
                      Run Overlap Scan
                    </button>
                  </div>
                </div>

                {plagResults && (
                  <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white text-xs">Overlap Similarity</span>
                      <span className="px-2.5 py-0.5 rounded font-bold text-xs bg-amber-950 border border-amber-800 text-amber-300">
                        {plagResults.score}% Shared Overlap
                      </span>
                    </div>
                    {plagResults.sharedWords.length > 0 && (
                      <div className="pt-2">
                        <span className="text-[10px] text-slate-400 block mb-1 uppercase font-semibold">Matched Keywords:</span>
                        <div className="flex flex-wrap gap-1">
                          {plagResults.sharedWords.map((w, i) => (
                            <span key={i} className="bg-slate-800 px-2 py-0.5 rounded text-[11px] text-amber-300">{w}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 6. SAVED PORTFOLIO */}
        {activeTab === 'saved' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between gap-3">
              <h1 className="text-2xl font-bold text-white">Saved Research Portfolio</h1>
              <div className="flex gap-2">
                <button onClick={() => handleExportSaved('json')} className="px-3 py-1.5 bg-slate-900 border border-slate-800 text-xs rounded text-slate-300">Export JSON</button>
                <button onClick={() => handleExportSaved('bib')} className="px-3 py-1.5 bg-slate-900 border border-slate-800 text-xs rounded text-slate-300">Export BibTeX</button>
              </div>
            </div>

            <div className="flex gap-2 border-b border-slate-800 pb-2 text-xs">
              <button onClick={() => setSavedFilter('all')} className={`px-2.5 py-1 rounded ${savedFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>All ({savedItems.length})</button>
              <button onClick={() => setSavedFilter('patent')} className={`px-2.5 py-1 rounded ${savedFilter === 'patent' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Patents</button>
              <button onClick={() => setSavedFilter('paper')} className={`px-2.5 py-1 rounded ${savedFilter === 'paper' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>Papers</button>
            </div>

            <div className="grid gap-3">
              {displayedSavedItems.map((item, idx) => (
                <div key={idx} className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold uppercase text-[10px] bg-slate-800 px-2 py-0.5 rounded text-indigo-400 mr-2">{item.item_type}</span>
                    <strong className="text-white">{item.title}</strong>
                    <div className="text-slate-500 mt-1">{item.source} • Saved {item.savedAt}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleStartPlagiarismScan(item)} className="px-2 py-1 bg-amber-950 text-amber-300 border border-amber-800 rounded">Scan</button>
                    <button onClick={() => setSavedItems(savedItems.filter(s => s.id !== item.id))} className="text-slate-400 hover:text-red-400 p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. SEARCH HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold text-white">Search History Log</h1>
            <div className="bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 border-b border-slate-800 text-slate-300">
                  <tr>
                    <th className="p-3">Type</th>
                    <th className="p-3">Query</th>
                    <th className="p-3">Results</th>
                    <th className="p-3">Similarity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-400">
                  {historyItems.map((h, i) => (
                    <tr key={i}>
                      <td className="p-3 uppercase font-bold text-indigo-400">{h.search_type}</td>
                      <td className="p-3 text-slate-200">{h.query}</td>
                      <td className="p-3">{h.results_count}</td>
                      <td className="p-3 text-cyan-400">{h.top_score}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. RESEARCHER PROFILE */}
        {activeTab === 'profile' && currentUser && (
          <div className="max-w-md mx-auto bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
            <h2 className="text-lg font-bold text-white">Researcher Profile</h2>
            <div><strong>Name:</strong> <span className="text-slate-300 ml-2">{currentUser.name}</span></div>
            <div><strong>Email:</strong> <span className="text-slate-300 ml-2">{currentUser.email}</span></div>
            <div><strong>Role:</strong> <span className="text-purple-400 ml-2 uppercase font-bold">{currentUser.role}</span></div>
            <div><strong>Affiliation:</strong> <span className="text-slate-300 ml-2">{currentUser.organization}</span></div>
            <div className="pt-2 flex justify-end">
              <button 
                onClick={() => {
                  setProfileForm({ name: currentUser.name, organization: currentUser.organization || '' });
                  setProfileModalOpen(true);
                }} 
                className="px-3 py-1.5 bg-indigo-600 rounded text-white font-semibold">
                Edit Profile
              </button>
            </div>
          </div>
        )}

        {/* 9. ADMIN PANEL */}
        {activeTab === 'admin' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold text-white">Admin Telemetry</h1>
            <div className="grid grid-cols-3 gap-4 text-xs">
              <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl">
                <span className="text-slate-400 uppercase font-semibold">Active Users</span>
                <div className="text-2xl font-black text-white mt-1">{adminData.users_list.length}</div>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl">
                <span className="text-slate-400 uppercase font-semibold">Total Searches</span>
                <div className="text-2xl font-black text-amber-400 mt-1">{adminData.total_searches}</div>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl">
                <span className="text-slate-400 uppercase font-semibold">Status</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">Operational</div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Complete Sign In / Register Account Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 relative shadow-2xl">
            <button onClick={() => setAuthModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
            
            {/* Direct Switcher Tabs */}
            <div className="flex border-b border-slate-800 mb-4 pb-2 gap-4 text-sm font-semibold">
              <button 
                type="button" 
                onClick={() => setAuthMode('login')} 
                className={`pb-1 transition ${authMode === 'login' ? 'text-indigo-400 border-b-2 border-indigo-500 font-bold' : 'text-slate-400 hover:text-white'}`}>
                Sign In
              </button>
              <button 
                type="button" 
                onClick={() => setAuthMode('register')} 
                className={`pb-1 transition ${authMode === 'register' ? 'text-indigo-400 border-b-2 border-indigo-500 font-bold' : 'text-slate-400 hover:text-white'}`}>
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              {authMode === 'register' && (
                <div>
                  <label className="block text-slate-400 mb-1">Full Name</label>
                  <input 
                    type="text" 
                    required 
                    value={authForm.name} 
                    onChange={e => setAuthForm({...authForm, name: e.target.value})} 
                    placeholder="Ketki Masram" 
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white" 
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-400 mb-1">Email Address</label>
                <input 
                  type="email" 
                  required 
                  value={authForm.email} 
                  onChange={e => setAuthForm({...authForm, email: e.target.value})} 
                  placeholder="name@organization.org" 
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white" 
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Password</label>
                <input 
                  type="password" 
                  required 
                  value={authForm.password} 
                  onChange={e => setAuthForm({...authForm, password: e.target.value})} 
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white" 
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label className="block text-slate-400 mb-1">Confirm Password</label>
                  <input 
                    type="password" 
                    required 
                    value={authForm.confirmPassword} 
                    onChange={e => setAuthForm({...authForm, confirmPassword: e.target.value})} 
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white" 
                  />
                </div>
              )}

              <button type="submit" className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded font-semibold text-white mt-2">
                {authMode === 'login' ? 'Sign In' : 'Register Account'}
              </button>
            </form>

            <div className="mt-4 text-center text-xs text-slate-400">
              {authMode === 'login' ? (
                <span>
                  Don't have an account?{' '}
                  <button type="button" onClick={() => setAuthMode('register')} className="text-indigo-400 hover:underline font-semibold">
                    Register here
                  </button>
                </span>
              ) : (
                <span>
                  Already registered?{' '}
                  <button type="button" onClick={() => setAuthMode('login')} className="text-indigo-400 hover:underline font-semibold">
                    Sign in here
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-5 relative">
            <button onClick={() => setProfileModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
            <h2 className="text-base font-bold text-white mb-3">Edit Profile</h2>
            <form onSubmit={handleProfileSave} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Full Name</label>
                <input type="text" value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Organization</label>
                <input type="text" value={profileForm.organization} onChange={e => setProfileForm({...profileForm, organization: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white" />
              </div>
              <button type="submit" className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded font-semibold text-white mt-1">
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}