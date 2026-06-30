import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import civicLogo from './assets/images/indian_civic_logo_1782559862444.jpg';
import civicBanner from './assets/images/indian_civic_banner_1782559845919.jpg';
import { Issue } from './types';
import CivicDashboard from './components/CivicDashboard';
import SimulationPanel from './components/SimulationPanel';
import ReportIssueModal from './components/ReportIssueModal';
import IssueDetailsModal from './components/IssueDetailsModal';
import ReportPDFView from './components/ReportPDFView';
import { LANGUAGES_DICTIONARY, LanguageContent } from './languages';
import { 
  ShieldCheck, 
  Map, 
  LayoutDashboard, 
  PlusCircle, 
  ListFilter, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Activity, 
  Zap, 
  HelpCircle,
  Sparkles,
  Info,
  Loader2,
  Sun,
  Moon,
  Languages,
  BookOpen,
  MessageSquare,
  Smartphone,
  Bell,
  X,
  ChevronRight
} from 'lucide-react';

export default function App() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'board' | 'reports' | 'simulation' | 'constitution'>('dashboard');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [language, setLanguage] = useState<string>('en');

  // Load and apply theme on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('civic-pulse-theme') as 'light' | 'dark' | null;
    const initialTheme = savedTheme || 'light';
    setTheme(initialTheme);
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const savedLang = localStorage.getItem('civic-pulse-lang');
    if (savedLang && LANGUAGES_DICTIONARY[savedLang]) {
      setLanguage(savedLang);
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('civic-pulse-theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleLanguageChange = (langKey: string) => {
    setLanguage(langKey);
    localStorage.setItem('civic-pulse-lang', langKey);
  };

  const currentLangContent = LANGUAGES_DICTIONARY[language] || LANGUAGES_DICTIONARY.en;
  const t = (key: keyof LanguageContent) => currentLangContent[key] || LANGUAGES_DICTIONARY.en[key];
  
  interface CivicNotification {
    id: string;
    type: 'sms' | 'whatsapp';
    phone: string;
    ward: string;
    message: string;
    timestamp: string;
    read: boolean;
  }

  const [notifications, setNotifications] = useState<CivicNotification[]>([
    {
      id: 'n-alert-1',
      type: 'whatsapp',
      phone: '+91 9845X X8560',
      ward: 'Ward 15 - Central Core',
      message: '🚨 CIVIC ALERT: A new High-Priority Water & Utilities leak has been reported in Ward 15. Municipal inspection team has been queued. Upvote on CivicPulse to escalate!',
      timestamp: new Date().toISOString(),
      read: false
    },
    {
      id: 'n-alert-2',
      type: 'sms',
      phone: '+91 9110X X4321',
      ward: 'Ward 15 - Central Core',
      message: '⚠️ SYSTEM WARNING: Ward 15 performance has dropped to 0% Resolution Rate. Automatic notification dispatched to Ward Commissioner. 3 critical tickets pending.',
      timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      read: false
    },
    {
      id: 'n-alert-3',
      type: 'whatsapp',
      phone: '+91 8884X X7290',
      ward: 'All Wards',
      message: '🏆 CONGRATS! Your profile sriskms786@gmail.com has achieved Gold Contributor status. Thank you for validating the Oakwood Creek Bed cleanup report!',
      timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      read: false
    },
    {
      id: 'n-1',
      type: 'whatsapp',
      phone: '+91 9845X X1204',
      ward: 'Ward 22 - West Sunset',
      message: '🟢 WhatsApp Broadcast: Streetlights Outage on Pine Street Boulevard has been marked as RESOLVED by Municipal Grid Division. New LED fixtures have been verified online. View after-photo on the portal!',
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      read: true
    },
    {
      id: 'n-2',
      type: 'sms',
      phone: '+91 9110X X3856',
      ward: 'Ward 15 - Central Core',
      message: '💬 SMS Alert: Pothole at 420 4th Avenue has moved from APPROVED to IN PROGRESS. Crew #4 has arrived with paving machinery. Expect lane shifts.',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      read: true
    },
    {
      id: 'n-3',
      type: 'sms',
      phone: '+91 8884X X7290',
      ward: 'Ward 15 - Central Core',
      message: '💬 SMS Alert: Oakwood Creek Bed Crowdfunding Campaign is fully backed at $150! Thank you to our 3 community sponsors.',
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      read: true
    }
  ]);

  const [showNotifCenter, setShowNotifCenter] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  const [toastNotification, setToastNotification] = useState<CivicNotification | null>(null);

  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [mapClickedCoords, setMapClickedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingIssues, setLoadingIssues] = useState(true);

  // Authenticated user email from runtime context
  const currentUserEmail = "sriskms786@gmail.com";

  const fetchIssues = async () => {
    try {
      const res = await fetch('/api/issues');
      if (res.ok) {
        const data = await res.json();
        setIssues(data);
      }
    } catch (e) {
      console.error('Failed to sync with local backend server:', e);
    } finally {
      setLoadingIssues(false);
    }
  };

  useEffect(() => {
    fetchIssues();
    // Intermittent auto-polling to keep simulation metrics updated in real-time
    const interval = setInterval(fetchIssues, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleReportSubmit = async (newIssueData: any) => {
    try {
      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newIssueData)
      });
      if (res.ok) {
        await fetchIssues();
      }
    } catch (err) {
      console.error('Failed to submit new issue:', err);
    }
  };

  const handleVoteSubmit = async (issueId: string, type: 'up' | 'down') => {
    try {
      const res = await fetch(`/api/issues/${issueId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, voterEmail: currentUserEmail })
      });
      if (res.ok) {
        const updated = await res.json();
        setIssues(issues.map(i => i.id === issueId ? updated : i));
        if (selectedIssue && selectedIssue.id === issueId) {
          setSelectedIssue(updated);
        }
      }
    } catch (err) {
      console.error('Voting failed:', err);
    }
  };

  const handleAddCommentSubmit = async (issueId: string, author: string, text: string, role: 'citizen' | 'official', imageUrl?: string | null) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, text, role, imageUrl })
      });
      if (res.ok) {
        const comment = await res.json();
        const updatedIssues = issues.map(i => {
          if (i.id === issueId) {
            const updated = { ...i, comments: [...i.comments, comment], updatedAt: new Date().toISOString() };
            if (selectedIssue && selectedIssue.id === issueId) {
              setSelectedIssue(updated);
            }
            return updated;
          }
          return i;
        });
        setIssues(updatedIssues);
      }
    } catch (err) {
      console.error('Failed to submit comment:', err);
    }
  };

  const handleUpdateStatusSubmit = async (issueId: string, status: string, note: string, resolvedImageUrl?: string) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, updater: 'City Official', note, resolvedImageUrl })
      });
      if (res.ok) {
        const updated = await res.json();
        const oldIssue = issues.find(i => i.id === issueId);
        const oldStatus = oldIssue ? oldIssue.status : 'Reported';

        setIssues(issues.map(i => i.id === issueId ? updated : i));
        if (selectedIssue && selectedIssue.id === issueId) {
          setSelectedIssue(updated);
        }

        // Simulate push notifications automated SMS / WhatsApp gateway
        const randomPhone = `+91 ${['9845', '9110', '8884', '7760'][Math.floor(Math.random() * 4)]}X X${Math.floor(1000 + Math.random() * 9000)}`;
        const isSms = Math.random() > 0.5;
        const channelPrefix = isSms ? '💬 SMS Alert' : '🟢 WhatsApp Broadcast';
        const wardLabel = updated.ward || 'Ward 15 - Central Core';
        
        const newNotif: CivicNotification = {
          id: `n-${Date.now()}`,
          type: isSms ? 'sms' : 'whatsapp',
          phone: randomPhone,
          ward: wardLabel,
          message: `${channelPrefix} [${wardLabel}]: '${updated.title}' has transitioned from "${oldStatus.toUpperCase()}" to "${status.toUpperCase()}". Official Note: "${note}"`,
          timestamp: new Date().toISOString(),
          read: false
        };

        setNotifications(prev => [newNotif, ...prev]);
        setUnreadCount(c => c + 1);
        setToastNotification(newNotif);

        // Auto-dismiss the temporary floating corner toast after 6 seconds
        setTimeout(() => {
          setToastNotification(current => current?.id === newNotif.id ? null : current);
        }, 6000);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleCrowdfundBackingSubmit = async (issueId: string, amount: number, name: string, email: string) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/crowdfund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, name, email })
      });
      if (res.ok) {
        const updated = await res.json();
        setIssues(issues.map(i => i.id === issueId ? updated : i));
        if (selectedIssue && selectedIssue.id === issueId) {
          setSelectedIssue(updated);
        }

        // Push micro-project backing alert
        const randomPhone = `+91 ${['9845', '9110', '8884', '7760'][Math.floor(Math.random() * 4)]}X X${Math.floor(1000 + Math.random() * 9000)}`;
        const wardLabel = updated.ward || 'Ward 15 - Central Core';
        const campaign = updated.crowdfund;
        const raisedAmt = campaign ? campaign.raisedAmount : 0;
        const targetAmt = campaign ? campaign.targetAmount : 150;
        const pct = Math.min(100, Math.round((raisedAmt / targetAmt) * 100));

        const newNotif: CivicNotification = {
          id: `n-${Date.now()}`,
          type: 'whatsapp',
          phone: randomPhone,
          ward: wardLabel,
          message: `🟢 WhatsApp Broadcast [${wardLabel}]: Neighbor ${name} pledged $${amount} to "${updated.title}"! Total raised: $${raisedAmt}/${targetAmt} (${pct}%). ${pct >= 100 ? "Goal met! Material procurement placed." : "A few dollars left to fully back Project #01!"}`,
          timestamp: new Date().toISOString(),
          read: false
        };

        setNotifications(prev => [newNotif, ...prev]);
        setUnreadCount(c => c + 1);
        setToastNotification(newNotif);

        setTimeout(() => {
          setToastNotification(current => current?.id === newNotif.id ? null : current);
        }, 6000);
      }
    } catch (err) {
      console.error('Failed to back crowdfund campaign:', err);
    }
  };

  // Filter issues based on criteria
  const filteredIssues = issues.filter(issue => {
    if (issue.status === 'Spam' && statusFilter !== 'Spam') return false;
    
    const matchesCategory = categoryFilter === 'All' || issue.category === categoryFilter;
    const matchesStatus = statusFilter === 'All' || issue.status === statusFilter;
    const matchesSearch = issue.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          issue.address.toLowerCase().includes(searchQuery.toLowerCase());
                          
    return matchesCategory && matchesStatus && matchesSearch;
  });

  // Coordinates mapping for our custom simulated geolocated map pins
  const minLat = 37.76;
  const maxLat = 37.79;
  const minLng = -122.45;
  const maxLng = -122.41;

  const mapX = (lng: number) => {
    const val = ((lng - minLng) / (maxLng - minLng)) * 100;
    return Math.max(5, Math.min(95, val)); // Clamp safety
  };

  const mapY = (lat: number) => {
    const val = (1 - (lat - minLat) / (maxLat - minLat)) * 100;
    return Math.max(5, Math.min(95, val)); // Clamp safety
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Percentage coords (0 to 100)
    const pctX = (x / rect.width) * 100;
    const pctY = (y / rect.height) * 100;

    // Inverse mapping to Lat/Lng
    const clickedLng = (pctX / 100) * (maxLng - minLng) + minLng;
    const clickedLat = (1 - pctY / 100) * (maxLat - minLat) + minLat;

    setMapClickedCoords({ lat: clickedLat, lng: clickedLng });
    setShowReportModal(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved': return 'bg-emerald-400 border-2 border-black text-black text-[10px] font-black uppercase tracking-wider';
      case 'In Progress': return 'bg-blue-400 border-2 border-black text-black text-[10px] font-black uppercase tracking-wider';
      case 'Approved': return 'bg-indigo-400 border-2 border-black text-black text-[10px] font-black uppercase tracking-wider';
      case 'Validating': return 'bg-yellow-400 border-2 border-black text-black text-[10px] font-black uppercase tracking-wider';
      case 'Spam': return 'bg-red-400 border-2 border-black text-black text-[10px] font-black uppercase tracking-wider';
      default: return 'bg-slate-300 border-2 border-black text-black text-[10px] font-black uppercase tracking-wider';
    }
  };

  const getUrgencyColor = (urg: string) => {
    switch (urg) {
      case 'Critical': return 'text-black bg-red-400 border-2 border-black text-[10px] font-black uppercase tracking-wider';
      case 'High': return 'text-black bg-amber-400 border-2 border-black text-[10px] font-black uppercase tracking-wider';
      case 'Medium': return 'text-black bg-blue-300 border-2 border-black text-[10px] font-black uppercase tracking-wider';
      default: return 'text-black bg-slate-200 border-2 border-black text-[10px] font-black uppercase tracking-wider';
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] dark:bg-[#0c1017] text-[#121212] dark:text-[#f8fafc] flex flex-col font-sans transition-colors" id="civic-app-root">
      
      {/* Indian Tricolor Accent Band */}
      <div className="h-8 w-full flex shrink-0 no-print border-b-2 border-black">
        <div className="flex-1 bg-[#FF9933]" title="Saffron" />
        <div className="w-24 bg-white flex items-center justify-center border-l-2 border-r-2 border-black relative" title="Ashoka White">
          {/* Ashoka Chakra icon */}
          <div className="w-6 h-6 rounded-full border-2 border-[#000080] flex items-center justify-center relative animate-spin-slow">
            <div className="w-[1px] h-full bg-[#000080] absolute transform rotate-0" />
            <div className="w-[1px] h-full bg-[#000080] absolute transform rotate-30" />
            <div className="w-[1px] h-full bg-[#000080] absolute transform rotate-60" />
            <div className="w-[1px] h-full bg-[#000080] absolute transform rotate-90" />
            <div className="w-[1px] h-full bg-[#000080] absolute transform rotate-120" />
            <div className="w-[1px] h-full bg-[#000080] absolute transform rotate-150" />
          </div>
        </div>
        <div className="flex-1 bg-[#138808]" title="Green" />
      </div>

      {/* Top Navigation Bar */}
      <header className="bg-white dark:bg-[#121824] border-b-4 border-black dark:border-white px-8 py-5 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0 no-print transition-colors">
        <div className="flex items-center space-x-4">
          <img 
            src={civicLogo} 
            alt="CivicPulse Indian Crest" 
            className="w-14 h-14 border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] object-cover"
            referrerPolicy="no-referrer"
          />
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-3xl font-black uppercase tracking-tighter font-display leading-none text-black dark:text-white">{t('welcome')}.</h1>
              <span className="text-[10px] font-mono font-black text-[#000080] dark:text-blue-400 bg-blue-100 dark:bg-blue-950/70 border border-[#000080] dark:border-blue-400 px-1.5 py-0.5">सत्यमेव जयते</span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wider mt-1.5">{t('slogan')}</p>
          </div>
        </div>

        {/* User Identity, Theme, Language Controls */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          
          {/* Theme Toggler */}
          <button
            onClick={toggleTheme}
            className="p-2 border-2 border-black dark:border-white bg-[#FF9933] hover:bg-amber-400 dark:bg-[#138808] dark:hover:bg-green-600 text-black dark:text-white rounded-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 transition cursor-pointer"
            title="Toggle Light/Dark Theme"
            id="theme-toggler-btn"
          >
            {theme === 'light' ? <Moon className="w-4.5 h-4.5 stroke-[2.5]" /> : <Sun className="w-4.5 h-4.5 stroke-[2.5] text-yellow-300" />}
          </button>

          {/* Language Selector */}
          <div className="flex items-center space-x-2 bg-white dark:bg-[#121824] px-2.5 py-1.5 border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]">
            <Languages className="w-4 h-4 text-[#000080] dark:text-blue-400 shrink-0" />
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-transparent text-xs font-mono font-black border-0 p-0 text-black dark:text-white focus:outline-none focus:ring-0 cursor-pointer uppercase pr-6"
              id="constitution-lang-selector"
            >
              {Object.entries(LANGUAGES_DICTIONARY).map(([key, value]) => (
                <option key={key} value={key} className="bg-white dark:bg-[#121824] text-black dark:text-white font-sans font-medium">
                  {value.nativeName} ({value.name})
                </option>
              ))}
            </select>
          </div>

          <div className="hidden lg:flex items-center space-x-1.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 px-3 py-1.5 border-2 border-black dark:border-white font-black uppercase tracking-wider text-[10px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span>Smart Mesh Active</span>
          </div>

          <div className="bg-white dark:bg-[#121824] p-1.5 border-2 border-black dark:border-white rounded-none flex items-center space-x-2 text-slate-800 dark:text-slate-200 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]">
            <div className="w-7 h-7 bg-yellow-300 border-2 border-black flex items-center justify-center font-black text-black text-sm">
              C
            </div>
            <div className="text-left font-mono text-[11px] leading-tight">
              <div className="font-black truncate max-w-28 sm:max-w-40">{currentUserEmail}</div>
              <div className="text-[9px] text-[#000080] dark:text-blue-400 font-black uppercase">Gold Contributor</div>
            </div>
          </div>
        </div>
      </header>

      {/* Primary Tab Bar */}
      <div className="bg-white dark:bg-[#121824] border-b-4 border-black dark:border-white px-6 py-3.5 flex flex-wrap gap-3 shrink-0 no-print overflow-x-auto scrollbar-none transition-colors">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center space-x-2 py-2 px-4 border-2 border-black dark:border-white text-xs font-black uppercase tracking-wider transition cursor-pointer ${
            activeTab === 'dashboard' 
              ? 'bg-black text-white dark:bg-white dark:text-black shadow-none' 
              : 'bg-white text-black dark:bg-[#121824] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>{t('dashboard')}</span>
        </button>
        
        <button
          onClick={() => setActiveTab('board')}
          className={`flex items-center space-x-2 py-2 px-4 border-2 border-black dark:border-white text-xs font-black uppercase tracking-wider transition cursor-pointer ${
            activeTab === 'board' 
              ? 'bg-black text-white dark:bg-white dark:text-black shadow-none' 
              : 'bg-white text-black dark:bg-[#121824] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]'
          }`}
        >
          <Map className="w-4 h-4" />
          <span>{t('grid')}</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center space-x-2 py-2 px-4 border-2 border-black dark:border-white text-xs font-black uppercase tracking-wider transition cursor-pointer ${
            activeTab === 'reports' 
              ? 'bg-black text-white dark:bg-white dark:text-black shadow-none' 
              : 'bg-white text-black dark:bg-[#121824] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t('aiLab')}</span>
        </button>

        <button
          onClick={() => setActiveTab('constitution')}
          className={`flex items-center space-x-2 py-2 px-4 border-2 border-black dark:border-white text-xs font-black uppercase tracking-wider transition cursor-pointer ${
            activeTab === 'constitution' 
              ? 'bg-[#FF9933] text-black shadow-none' 
              : 'bg-white text-black dark:bg-[#121824] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{t('constCorner')}</span>
        </button>

        <button
          onClick={() => setActiveTab('simulation')}
          className={`flex items-center space-x-2 py-2 px-4 border-2 border-black dark:border-white text-xs font-black uppercase tracking-wider transition cursor-pointer ${
            activeTab === 'simulation' 
              ? 'bg-indigo-600 text-white dark:bg-indigo-400 dark:text-black shadow-none' 
              : 'bg-white text-black dark:bg-[#121824] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>{t('simBench')}</span>
        </button>
      </div>

      {/* Main Content Body */}
      <main className="flex-1 overflow-y-auto p-6 md:p-8 max-w-7xl w-full mx-auto">
        {loadingIssues ? (
          <div className="h-96 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            <span className="text-xs text-slate-400">Synchronizing with community ledger...</span>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <CivicDashboard issues={issues} onSelectIssue={(issue) => setSelectedIssue(issue)} onRefreshData={fetchIssues} />
              </motion.div>
            )}

            {activeTab === 'board' && (
              <motion.div 
                key="board"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-8 animate-in fade-in"
              >
                {/* Simulated Geolocation Map Panel */}
                <div className="brutalist-card p-6 space-y-4 rounded-none bg-white dark:bg-[#121824] transition-colors">
                  <div className="space-y-1">
                    <h3 className="font-black text-[#121212] dark:text-white font-display text-lg uppercase tracking-tight flex items-center space-x-2">
                      <Map className="w-5 h-5 text-black dark:text-white" />
                      <span>Simulated Geolocation Community Grid</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">Interactive live pins rendering geolocated citizen complaints across the city grid. <span className="text-indigo-600 dark:text-indigo-400 font-bold">💡 Tip: Click anywhere on the map grid to pin and report a new issue there!</span></p>
                  </div>
 
                  {/* SVG Illustrated Map Map Canvas */}
                  <div 
                    onClick={handleMapClick}
                    className="w-full h-80 bg-slate-100 dark:bg-slate-900 relative overflow-hidden border-4 border-black dark:border-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] transition-colors cursor-crosshair"
                    title="Click anywhere on the map grid to report a new geolocated issue!"
                  >
                    <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
                      {/* Grid Lines background */}
                      <defs>
                        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#grid)" />
 
                      {/* Illustrated diagonal Blue River */}
                      <path d="M -50 200 C 150 150, 300 280, 500 240 C 700 200, 850 320, 1100 280 L 1100 320 L -50 320 Z" fill="#e0f2fe" className="dark:fill-blue-950/40" opacity="0.65" />
                      <path d="M -50 200 C 150 150, 300 280, 500 240 C 700 200, 850 320, 1100 280" fill="none" stroke="#bae6fd" className="dark:stroke-blue-800" strokeWidth="4" />
 
                      {/* Illustrated Park Green blocks */}
                      <rect x="10%" y="15%" width="18%" height="22%" rx="0" fill="#f0fdf4" stroke="currentColor" className="dark:fill-emerald-950/20 text-black dark:text-white" strokeWidth="2" />
                      <text x="19%" y="27%" className="fill-black dark:fill-white font-black" fontSize="10" fontWeight="900" textAnchor="middle" opacity="0.8">OAKWOOD PARK</text>
 
                      <rect x="70%" y="45%" width="22%" height="30%" rx="0" fill="#f0fdf4" stroke="currentColor" className="dark:fill-emerald-950/20 text-black dark:text-white" strokeWidth="2" />
                      <text x="81%" y="62%" className="fill-black dark:fill-white font-black" fontSize="10" fontWeight="900" textAnchor="middle" opacity="0.8">NATURE PRESERVE</text>
 
                      {/* Main street lines */}
                      <line x1="0" y1="50%" x2="100%" y2="50%" stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="16" strokeDasharray="8 4" opacity="0.5" />
                      <line x1="55%" y1="0" x2="55%" y2="100%" stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="16" strokeDasharray="8 4" opacity="0.5" />
                    </svg>
 
                    {/* Dynamic Clickable Issue Pins */}
                    {filteredIssues.map(issue => {
                      const cx = mapX(issue.longitude);
                      const cy = mapY(issue.latitude);
                      
                      return (
                        <div 
                          key={issue.id}
                          style={{ left: `${cx}%`, top: `${cy}%` }}
                          onClick={(e) => { e.stopPropagation(); setSelectedIssue(issue); }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer z-10"
                        >
                          {/* Ripple effect for Critical issues */}
                          {issue.urgency === 'Critical' && (
                            <span className="absolute inline-flex h-8 w-8 -left-2 -top-2 rounded-none bg-red-400 opacity-40 animate-ping" />
                          )}
                          <div className={`p-1.5 border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transition duration-150 transform hover:scale-125 hover:-translate-y-1 ${
                            issue.status === 'Resolved' ? 'bg-emerald-400 text-black' : 
                            issue.status === 'In Progress' ? 'bg-blue-400 text-black' :
                            issue.urgency === 'Critical' ? 'bg-red-400 text-black animate-bounce' : 'bg-yellow-400 text-black'
                          }`}>
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </div>
                          
                          {/* Tooltip */}
                          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] font-black uppercase tracking-wider border-2 border-white py-1.5 px-3 opacity-0 group-hover:opacity-100 transition duration-150 whitespace-nowrap shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] pointer-events-none z-50">
                            <span className="block font-black truncate max-w-40">{issue.title}</span>
                            <span className="text-[9px] text-yellow-300 capitalize">{issue.category} • {issue.status}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
 
                {/* Filters and List view */}
                <div className="brutalist-card p-6 space-y-6 rounded-none bg-white dark:bg-[#121824] transition-colors">
                  
                  {/* Filter Controls Header */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b-4 border-black pb-5">
                    <div className="flex items-center space-x-2 text-black">
                      <ListFilter className="w-5 h-5" />
                      <h3 className="font-black font-display text-lg uppercase tracking-tight">Active Issues Ledger</h3>
                    </div>
 
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                      {/* Search Input */}
                      <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search complaints, division..."
                        className="border-2 border-black rounded-none py-1.5 px-3 text-xs font-mono font-bold bg-white focus:outline-none focus:ring-0 focus:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-black placeholder-slate-400 flex-1 md:flex-initial"
                      />
 
                      {/* Category Filter */}
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="border-2 border-black rounded-none py-1.5 px-3 text-xs font-mono font-bold bg-white text-black focus:outline-none focus:ring-0 focus:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
                      >
                        <option value="All">All Categories</option>
                        <option value="Roads & Sidewalks">Roads & Sidewalks</option>
                        <option value="Waste & Sanitation">Waste & Sanitation</option>
                        <option value="Street Lighting">Street Lighting</option>
                        <option value="Water & Utilities">Water & Utilities</option>
                        <option value="Parks & Environment">Parks & Environment</option>
                        <option value="Public Safety">Public Safety</option>
                      </select>
 
                      {/* Status Filter */}
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="border-2 border-black rounded-none py-1.5 px-3 text-xs font-mono font-bold bg-white text-black focus:outline-none focus:ring-0 focus:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Validating">Validating</option>
                        <option value="Approved">Approved</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Spam">Spam/Filtered</option>
                      </select>
 
                      {/* Trigger Report Modal */}
                      <button
                        onClick={() => { setMapClickedCoords(null); setShowReportModal(true); }}
                        className="brutalist-btn py-1.5 px-4 text-xs flex items-center space-x-1.5"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>File Report</span>
                      </button>
                    </div>
                  </div>
 
                  {/* Issues Grid Ledger */}
                  {filteredIssues.length === 0 ? (
                    <div className="text-center py-16 text-slate-500 space-y-3">
                      <HelpCircle className="w-10 h-10 mx-auto text-black" />
                      <p className="text-sm font-mono font-bold uppercase">No active claims matching filter parameters.</p>
                      <button onClick={() => { setCategoryFilter('All'); setStatusFilter('All'); setSearchQuery(''); }} className="text-xs font-black text-black underline uppercase tracking-wider hover:text-red-500">
                        Reset filter indices
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredIssues.map(issue => (
                        <div 
                          key={issue.id}
                          onClick={() => setSelectedIssue(issue)}
                          className="border-2 border-black bg-white hover:bg-yellow-50/20 p-5 space-y-4 cursor-pointer shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition duration-150 rounded-none group relative overflow-hidden"
                        >
                          {/* Sparkle badge if analyzed by AI */}
                          {issue.resolutionPlan && (
                            <div className="absolute top-0 right-0 bg-yellow-300 border-l-2 border-b-2 border-black text-black px-3 py-1 flex items-center space-x-1 text-[9px] font-black font-mono">
                              <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                              <span>AI READY</span>
                            </div>
                          )}
 
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-[10px] font-mono text-black bg-slate-100 border border-black px-2 py-0.5 font-bold uppercase">
                              #{issue.id}
                            </span>
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-none border font-bold ${getUrgencyColor(issue.urgency)}`}>
                              {issue.urgency}
                            </span>
                          </div>
 
                          <div className="space-y-1">
                            <h4 className="font-black text-black text-base group-hover:underline transition font-display">
                              {issue.title}
                            </h4>
                            <p className="text-slate-500 text-[11px] font-mono">{issue.address}</p>
                          </div>
 
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-sans">
                            {issue.description}
                          </p>

                          {/* Image preview thumbnail */}
                          {issue.imageUrl && (
                            <div className="h-28 w-full border-2 border-black rounded-none overflow-hidden relative">
                              <img src={issue.imageUrl} alt={issue.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              {issue.status === 'Resolved' && (
                                <span className="absolute bottom-2 right-2 bg-emerald-500 border border-black text-white font-black font-mono text-[9px] px-1.5 py-0.5 uppercase shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
                                  Solved ✓
                                </span>
                              )}
                            </div>
                          )}

                          {/* Footer details */}
                          <div className="flex justify-between items-center pt-3 border-t border-slate-200 text-[11px]">
                            <span className={`px-2 py-0.5 rounded-none font-bold ${getStatusColor(issue.status)}`}>
                              {issue.status}
                            </span>
                            
                            <div className="flex items-center space-x-2 text-slate-500 font-mono">
                              <span><strong>{issue.upvotes}</strong> upvotes</span>
                              <span>•</span>
                              <span><strong>{issue.comments.length}</strong> comments</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                </div>
              </motion.div>
            )}

            {activeTab === 'constitution' && (
              <motion.div 
                key="constitution"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-8 no-print"
              >
                {/* Hero Header with Generated Banner */}
                <div className="brutalist-card relative overflow-hidden h-64 md:h-80 flex items-end p-8 bg-black dark:border-white transition-colors">
                  <img 
                    src={civicBanner} 
                    alt="Indian Civic Integrity Banner" 
                    className="absolute inset-0 w-full h-full object-cover opacity-85 dark:opacity-70 transition-opacity"
                    referrerPolicy="no-referrer"
                  />
                  {/* Saffron, White, Green Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  
                  <div className="relative z-10 space-y-2 text-white">
                    <span className="text-[10px] bg-[#FF9933] text-black border border-black font-black uppercase tracking-wider px-3 py-1">
                      CONSTITUTIONAL CIVIC CONTEXT
                    </span>
                    <h2 className="text-3xl md:text-5xl font-black uppercase font-display tracking-tight text-white leading-tight">
                      {t('pledgeTitle')}
                    </h2>
                    <p className="text-xs font-mono text-slate-300">
                      Upholding the 8th Schedule of the Constitution of India in 22 Official Languages.
                    </p>
                  </div>
                </div>

                {/* Main Oath & Ashoka Chakra Interactive Scroll Card */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  
                  {/* The Oath / Scroll Card */}
                  <div className="lg:col-span-2 brutalist-card p-8 bg-amber-50/10 dark:bg-[#121824] border-4 border-black dark:border-white relative overflow-hidden flex flex-col justify-between min-h-[380px]">
                    {/* Decorative border strip */}
                    <div className="absolute top-0 left-0 right-0 h-2 flex">
                      <div className="flex-1 bg-[#FF9933]" />
                      <div className="flex-1 bg-white" />
                      <div className="flex-1 bg-[#138808]" />
                    </div>

                    <div className="space-y-6 pt-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-mono font-black text-[#000080] dark:text-blue-400 bg-blue-100 dark:bg-blue-950/70 border-2 border-black dark:border-white px-3 py-1 uppercase">
                          {t('oathTitle')}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 uppercase font-black">
                          Satyameva Jayate • सत्यमेव जयते
                        </span>
                      </div>

                      <div className="space-y-4">
                        <p className="text-xl md:text-2xl font-black font-display text-slate-800 dark:text-slate-100 uppercase tracking-tight">
                          {t('pledgeTitle')}
                        </p>
                        
                        {/* Elegant display quote layout */}
                        <div className="border-l-4 border-[#FF9933] pl-6 py-2 my-4">
                          <p className="text-lg md:text-xl font-medium text-[#121212] dark:text-[#f8fafc] italic leading-relaxed font-sans">
                            "{t('oathText')}"
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t-2 border-black dark:border-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-mono font-bold text-slate-500 uppercase">National Motto of India</p>
                        <p className="text-lg font-black text-[#000080] dark:text-blue-400 font-display">
                          {t('mottoText')}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border-2 border-black dark:border-white px-4 py-2 text-xs font-black uppercase font-mono shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-[2.5]" />
                        <span>Sovereign Citizen Verified</span>
                      </div>
                    </div>
                  </div>

                  {/* High Craft Rotating Ashoka Chakra Card */}
                  <div className="brutalist-card p-8 bg-white dark:bg-[#121824] flex flex-col items-center justify-center text-center space-y-6 border-4 border-black dark:border-white min-h-[380px]">
                    <div className="relative group cursor-pointer">
                      {/* Chakra outer glow on hover */}
                      <div className="absolute inset-0 rounded-full bg-blue-400 opacity-0 group-hover:opacity-10 blur-md transition duration-300" />
                      
                      {/* Pure SVG 24-spoke Ashoka Chakra */}
                      <svg 
                        className="w-44 h-44 text-[#000080] dark:text-blue-400 animate-spin-slow transition-transform transform group-hover:scale-110 duration-500" 
                        viewBox="0 0 100 100" 
                        xmlns="http://www.w3.org/2000/svg"
                        style={{ animationDuration: '40s' }}
                      >
                        <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2.5" />
                        <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="0.75" />
                        <circle cx="50" cy="50" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="50" cy="50" r="3.5" fill="currentColor" />
                        {/* Render 24 spokes */}
                        {Array.from({ length: 24 }).map((_, idx) => {
                          const angle = (idx * 360) / 24;
                          return (
                            <g key={idx} transform={`rotate(${angle} 50 50)`}>
                              <line x1="50" y1="50" x2="50" y2="8" stroke="currentColor" strokeWidth="0.85" />
                              <polygon points="50,15 48.5,22 51.5,22" fill="currentColor" />
                              <circle cx="50" cy="8" r="1.1" fill="currentColor" />
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xl font-black uppercase font-display tracking-tight text-[#000080] dark:text-blue-400">
                        THE ASHOKA CHAKRA
                      </p>
                      <p className="text-xs font-mono text-slate-500 leading-relaxed max-w-xs mx-auto">
                        The 24 spokes represent the 24 hours of the day, symbolizing the constant movement, progress, and righteousness (Dharma) of the nation.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 22 Approved Languages Selection Grid */}
                <div className="space-y-4">
                  <div className="border-b-4 border-black dark:border-white pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="font-black font-display text-2xl uppercase tracking-tight text-black dark:text-white">
                      Constitution 8th Schedule (22 Official Languages)
                    </h3>
                    <span className="text-xs font-mono font-black text-slate-500 dark:text-slate-400 uppercase">
                      Select below to change application language
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {Object.entries(LANGUAGES_DICTIONARY).map(([key, value]) => {
                      const isSelected = language === key;
                      return (
                        <div 
                          key={key}
                          onClick={() => handleLanguageChange(key)}
                          className={`border-2 border-black dark:border-white p-4 cursor-pointer text-center space-y-2 select-none transition duration-150 transform hover:scale-105 ${
                            isSelected 
                              ? 'bg-yellow-300 dark:bg-yellow-400 text-black shadow-none border-t-4 border-t-[#FF9933] border-b-4 border-b-[#138808]' 
                              : 'bg-white dark:bg-[#121824] text-black dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] dark:shadow-[3px_3px_0px_0px_rgba(255,255,255,1)]'
                          }`}
                        >
                          <div className="font-black text-lg font-sans">
                            {value.nativeName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 uppercase">
                            {value.name}
                          </div>
                          <div className="text-[9px] font-sans text-slate-400 dark:text-slate-300 truncate max-w-full">
                            {value.mottoText}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'reports' && (
              <motion.div 
                key="reports"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <ReportPDFView issues={issues} userEmail={currentUserEmail} />
              </motion.div>
            )}

            {activeTab === 'simulation' && (
              <motion.div 
                key="simulation"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <SimulationPanel issues={issues} onRefreshData={fetchIssues} onSelectIssue={(issue) => setSelectedIssue(issue)} />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-[10px] text-slate-400 font-mono uppercase tracking-wider shrink-0 no-print mt-auto">
        <span>© 2026 Civic Collaboration Platform • Powered by Google Gemini 3.5 Automation • Vibe2Vibe Challenge Edition</span>
      </footer>

      {/* Report Issue Modal Overlay */}
      <AnimatePresence>
        {showReportModal && (
          <ReportIssueModal 
            onClose={() => {
              setShowReportModal(false);
              setMapClickedCoords(null);
            }}
            onSubmit={handleReportSubmit}
            userEmail={currentUserEmail}
            initialLatitude={mapClickedCoords?.lat}
            initialLongitude={mapClickedCoords?.lng}
          />
        )}
      </AnimatePresence>

      {/* Issue Details Modal Overlay */}
      <AnimatePresence>
        {selectedIssue && (
          <IssueDetailsModal 
            issue={selectedIssue}
            onClose={() => setSelectedIssue(null)}
            onVote={handleVoteSubmit}
            onAddComment={handleAddCommentSubmit}
            onUpdateStatus={handleUpdateStatusSubmit}
            onCrowdfund={handleCrowdfundBackingSubmit}
          />
        )}
      </AnimatePresence>

      {/* --- LIVE PUSH NOTIFICATIONS GATEWAY WIDGETS --- */}
      
      {/* 1. Temporary Floating Corner Toast (appears when new status changes are pushed) */}
      <AnimatePresence>
        {toastNotification && (
          <motion.div
            initial={{ opacity: 0, x: 100, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            className="fixed bottom-24 right-6 z-50 max-w-sm w-full bg-white dark:bg-[#121824] border-4 border-black p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-start space-x-3.5"
            id="notif-live-toast"
          >
            <div className={`p-2 border-2 border-black rounded-none ${toastNotification.type === 'sms' ? 'bg-[#FF9933] text-black' : 'bg-[#138808] text-white'}`}>
              {toastNotification.type === 'sms' ? <MessageSquare className="w-5 h-5 stroke-[2.5]" /> : <Smartphone className="w-5 h-5 stroke-[2.5]" />}
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono font-black uppercase text-slate-500">Live Notification Dispatch</span>
                <button onClick={() => setToastNotification(null)} className="text-slate-400 hover:text-black">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs font-black tracking-tight leading-snug text-slate-900 dark:text-white">
                {toastNotification.message}
              </p>
              <div className="flex justify-between text-[9px] font-mono text-slate-400">
                <span>To: {toastNotification.phone}</span>
                <span>Just Now</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Floating Action Button to toggle Smartphone Mockup Drawer */}
      <div className="fixed bottom-6 right-6 z-40 no-print flex items-center space-x-2">
        {unreadCount > 0 && (
          <span className="bg-red-500 text-white font-mono font-black text-[9px] px-2 py-0.5 border border-black animate-bounce shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
            {unreadCount} NEW DISPATCHES
          </span>
        )}
        <button
          onClick={() => {
            setShowNotifCenter(!showNotifCenter);
            setUnreadCount(0); // clear count on open
          }}
          className="w-14 h-14 bg-emerald-500 hover:bg-emerald-600 text-white border-4 border-black rounded-none shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 hover:-translate-x-0.5 active:translate-x-0 active:translate-y-0 transition flex items-center justify-center relative cursor-pointer"
          id="toggle-phone-drawer-btn"
          title="Open Citizens SMS/WhatsApp Broadcast Portal"
        >
          {showNotifCenter ? (
            <X className="w-6 h-6 stroke-[2.5]" />
          ) : (
            <>
              <Smartphone className="w-6 h-6 stroke-[2.5]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-650 rounded-full border border-black animate-pulse" />
              )}
            </>
          )}
        </button>
      </div>

      {/* 3. Smartphone Mockup drawer (Simulates Citizens Receipt Feed) */}
      <AnimatePresence>
        {showNotifCenter && (
          <motion.div
            initial={{ opacity: 0, x: 350, y: 100 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 350, y: 100 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-24 right-6 z-45 w-[335px] h-[580px] bg-[#121212] border-8 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col no-print overflow-hidden rounded-[30px]"
            id="smartphone-mockup"
          >
            {/* Phone Ear Speaker / Camera Notch */}
            <div className="w-full h-6 bg-black flex justify-center items-center relative shrink-0">
              <div className="w-24 h-4 bg-[#121212] rounded-b-xl absolute top-0 flex items-center justify-center space-x-1.5 px-3">
                <div className="w-10 h-1 bg-neutral-800 rounded-full" />
                <div className="w-2.5 h-2.5 bg-neutral-900 rounded-full" />
              </div>
              <div className="w-full flex justify-between px-5 text-[9px] font-mono text-neutral-400">
                <span>BSNL 5G</span>
                <span>12:30 PM IST</span>
              </div>
            </div>

            {/* Phone screen content area */}
            <div className="flex-1 bg-neutral-100 flex flex-col overflow-hidden text-[#121212]">
              
              {/* Phone Header */}
              <div className="bg-emerald-600 p-4 border-b-2 border-black flex items-center justify-between text-white">
                <div className="flex items-center space-x-2">
                  <Bell className="w-5 h-5" />
                  <div>
                    <h4 className="font-black text-xs uppercase tracking-tight">Push Dispatch Gateway</h4>
                    <span className="text-[9px] font-mono text-emerald-100 block leading-none">Citizens Alerts Simulation Log</span>
                  </div>
                </div>
                <button onClick={() => setShowNotifCenter(false)} className="text-emerald-100 hover:text-white">
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Informative info strip */}
              <div className="bg-amber-100 border-b border-black text-amber-900 text-[9.5px] font-medium px-3.5 py-2 leading-snug">
                🚨 Residents receive dynamic SMS or WhatsApp alerts instantly on state change or crowdfunding goals. Try changing an issue's status in the simulator/portal to see dispatches send in real-time!
              </div>

              {/* Message Streams list */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#f5f5f5]">
                {notifications.length === 0 ? (
                  <div className="text-center py-20 text-slate-400 text-xs font-mono">
                    No notifications in buffer.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id}
                      className={`p-3 border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-xs space-y-1.5 transition ${
                        notif.type === 'sms' 
                          ? 'bg-orange-50/90 border-orange-500' 
                          : 'bg-emerald-50/90 border-emerald-500'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[9px] font-mono text-slate-500 font-bold">
                        <span className={notif.type === 'sms' ? 'text-orange-700' : 'text-emerald-700'}>
                          {notif.type === 'sms' ? '💬 SMS NOTIFICATION' : '🟢 WHATSAPP BROADCAST'}
                        </span>
                        <span>{new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-[11px] leading-snug font-medium text-slate-800">
                        {notif.message}
                      </p>
                      <div className="flex justify-between text-[9px] font-mono text-slate-400 border-t border-dashed border-slate-200 pt-1">
                        <span>Radius Target: 1.5km</span>
                        <span>Ward: {notif.ward}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Home bar button simulation */}
              <div className="bg-neutral-200 border-t border-neutral-300 py-1 flex justify-center shrink-0">
                <button 
                  onClick={() => {
                    setNotifications([
                      {
                        id: 'n-default',
                        type: 'whatsapp',
                        phone: '+91 99999 XXXXX',
                        ward: 'All Wards',
                        message: '🟢 System Reset: Gateway ledger has been cleared.',
                        timestamp: new Date().toISOString(),
                        read: true
                      }
                    ]);
                  }}
                  className="text-[9px] font-mono text-slate-500 hover:underline uppercase"
                >
                  Clear Logs
                </button>
              </div>
            </div>

            {/* Bottom physical home indicator mockup */}
            <div className="h-4 bg-black flex justify-center items-center shrink-0 pb-1">
              <div className="w-28 h-1 bg-neutral-700 rounded-full" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
