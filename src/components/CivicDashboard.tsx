import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Issue, CommunityMetrics, UrgencyLevel } from '../types';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Users, 
  Activity, 
  BarChart3, 
  PieChart, 
  Award, 
  DollarSign, 
  TrendingUp, 
  MapPin, 
  ThumbsUp,
  Cpu,
  Database,
  Sparkles,
  Code,
  Table,
  Check
} from 'lucide-react';

interface CivicDashboardProps {
  issues: Issue[];
  onSelectIssue: (issue: Issue) => void;
  onRefreshData?: () => void;
}

export default function CivicDashboard({ issues, onSelectIssue, onRefreshData }: CivicDashboardProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'leaderboard' | 'crowdfunds' | 'insight-lab'>('analytics');
  const [contributors, setContributors] = useState<any[]>([]);
  const [reallocating, setReallocating] = useState(false);
  const [dismissedAlert, setDismissedAlert] = useState(false);
  
  // Interactive database schema & SQL demo states
  const [selectedDbTable, setSelectedDbTable] = useState<'users' | 'wards' | 'issues' | 'upvotes' | 'crowdfunds'>('issues');
  const [selectedSqlQuery, setSelectedSqlQuery] = useState<string>('ward_15_pending');

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      fetch('/api/contributors')
        .then(res => res.json())
        .then(data => {
          // Sort by points descending
          const sorted = data.sort((a: any, b: any) => b.points - a.points);
          setContributors(sorted);
        })
        .catch(err => console.error('Failed to load contributors:', err));
    }
  }, [activeTab, issues]); // Re-fetch on issues update so points update in real-time!

  // Compute metrics in real-time
  const total = issues.length;
  const resolved = issues.filter(i => i.status === 'Resolved').length;
  const inProgress = issues.filter(i => i.status === 'In Progress').length;
  const validating = issues.filter(i => i.status === 'Validating').length;
  const approved = issues.filter(i => i.status === 'Approved').length;
  const spam = issues.filter(i => i.status === 'Spam').length;

  const activeIssuesCount = total - resolved - spam;
  const resolutionRate = total > 0 ? Math.round(((resolved) / (total - spam || 1)) * 100) : 0;

  // Category grouping
  const categoryCounts: { [key: string]: number } = {};
  // Urgency grouping
  const urgencyCounts: { [key in UrgencyLevel]: number } = {
    Low: 0,
    Medium: 0,
    High: 0,
    Critical: 0
  };

  // Ward grouping
  const wardPerformance: { [key: string]: { total: number; resolved: number; active: number } } = {};

  issues.forEach(issue => {
    if (issue.status !== 'Spam') {
      categoryCounts[issue.category] = (categoryCounts[issue.category] || 0) + 1;
      urgencyCounts[issue.urgency] = (urgencyCounts[issue.urgency] || 0) + 1;

      const wardName = issue.ward || 'Ward 15 - Central Core';
      if (!wardPerformance[wardName]) {
        wardPerformance[wardName] = { total: 0, resolved: 0, active: 0 };
      }
      wardPerformance[wardName].total += 1;
      if (issue.status === 'Resolved') {
        wardPerformance[wardName].resolved += 1;
      } else {
        wardPerformance[wardName].active += 1;
      }
    }
  });

  const categories = Object.keys(categoryCounts).map(cat => ({
    name: cat,
    count: categoryCounts[cat]
  })).sort((a, b) => b.count - a.count);

  const urgencies = (Object.keys(urgencyCounts) as UrgencyLevel[]).map(urg => ({
    level: urg,
    count: urgencyCounts[urg]
  }));

  const wards = Object.keys(wardPerformance).map(name => {
    const data = wardPerformance[name];
    const rate = data.total > 0 ? Math.round((data.resolved / data.total) * 100) : 0;
    return {
      name,
      total: data.total,
      resolved: data.resolved,
      active: data.active,
      resolutionRate: rate,
      isNeglected: rate < 40 && data.active > 0
    };
  }).sort((a, b) => b.active - a.active);

  // Filter issues with active crowdfunding campaigns
  const crowdfundingCampaigns = issues.filter(i => i.crowdfund && i.status !== 'Resolved' && i.status !== 'Spam');

  // Highlight community contributors / most upvoted issues
  const hotIssues = [...issues]
    .filter(i => i.status !== 'Spam' && i.status !== 'Resolved')
    .sort((a, b) => b.upvotes - a.upvotes)
    .slice(0, 3);

  // Colors mapping for category visualization
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Roads & Sidewalks': return 'bg-blue-400';
      case 'Waste & Sanitation': return 'bg-emerald-400';
      case 'Public Safety': return 'bg-red-400';
      case 'Water & Utilities': return 'bg-cyan-300';
      case 'Parks & Environment': return 'bg-lime-400';
      case 'Street Lighting': return 'bg-yellow-300';
      default: return 'bg-slate-350';
    }
  };

  const getUrgencyTextColor = (urg: string) => {
    switch (urg) {
      case 'Critical': return 'text-black bg-red-400 border-2 border-black font-black uppercase tracking-wider';
      case 'High': return 'text-black bg-amber-400 border-2 border-black font-black uppercase tracking-wider';
      case 'Medium': return 'text-black bg-blue-300 border-2 border-black font-black uppercase tracking-wider';
      default: return 'text-black bg-slate-200 border-2 border-black font-black uppercase tracking-wider';
    }
  };

  const getBadgeColor = (badge: string) => {
    switch (badge) {
      case 'Gold Contributor': return 'bg-yellow-100 text-yellow-850 border border-yellow-300';
      case 'Silver Guardian':
      case 'Silver Contributor': return 'bg-slate-100 text-slate-800 border border-slate-300';
      case 'Bronze Ranger': return 'bg-amber-150 text-amber-800 border border-amber-300';
      default: return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
    }
  };

  const maxCategoryCount = Math.max(...categories.map(c => c.count), 1);

  return (
    <div className="space-y-8 animate-in fade-in duration-350">
      
      {/* Tab Navigation Row */}
      <div className="flex border-b-4 border-black font-black uppercase text-xs overflow-x-auto gap-2 bg-slate-100/50 dark:bg-slate-900/50 p-2 rounded-t-lg">
        {[
          { id: 'analytics', label: 'Ward Analytics & Heatmaps', icon: BarChart3, activeBg: 'bg-[#FF9933] text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]' },
          { id: 'leaderboard', label: 'Contributor Leaderboard', icon: Award, activeBg: 'bg-white dark:bg-slate-800 text-[#000080] dark:text-blue-400 border-[#000080] dark:border-blue-450 shadow-[3px_3px_0px_0px_rgba(0,0,80,1)]' },
          { id: 'crowdfunds', label: 'Community Crowdfunding', icon: DollarSign, activeBg: 'bg-[#138808] text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]' },
          { id: 'insight-lab', label: 'AI Insight & SQL Database', icon: Cpu, activeBg: 'bg-[#000080] text-white border-yellow-300 shadow-[3px_3px_0px_0px_rgba(255,153,51,1)]' }
        ].map(tab => {
          const IconComp = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-5 transition flex items-center space-x-2 shrink-0 border-2 border-black dark:border-white ${
                isSelected 
                  ? `${tab.activeBg} -translate-y-0.5` 
                  : 'bg-white dark:bg-[#121824] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] dark:shadow-[1px_1px_0px_0px_rgba(255,255,255,0.2)]'
              }`}
            >
              <IconComp className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'analytics' && (
        <div className="space-y-8">
          {/* Urgent System Alert for Neglected Wards */}
          {(() => {
            const ward8Issue = issues.find(i => i.ward === 'Ward 8 - South Mission' && i.status !== 'Spam');
            const ward8Status = ward8Issue ? ward8Issue.status : null;
            
            if (dismissedAlert || !ward8Issue) return null;

            return (
              <div 
                className={`border-4 p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col md:flex-row items-start md:items-center justify-between gap-5 transition-all duration-300 ${
                  ward8Status === 'Resolved'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-[4px_4px_0px_0px_rgba(5,150,105,1)]'
                    : ward8Status === 'In Progress'
                    ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-[4px_4px_0px_0px_rgba(217,119,6,1)]'
                    : 'border-red-650 bg-red-50 text-red-950 animate-pulse'
                }`} 
                id="ward-alert-banner"
              >
                <div className="flex items-start space-x-3.5">
                  {ward8Status === 'Resolved' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5 stroke-[2.5]" />
                  ) : (
                    <AlertTriangle className={`w-6 h-6 shrink-0 mt-0.5 ${ward8Status === 'In Progress' ? 'text-amber-600' : 'text-red-600'}`} />
                  )}
                  <div className="space-y-1 max-w-2xl">
                    <span className={`text-[10px] font-black uppercase tracking-wider font-mono ${
                      ward8Status === 'Resolved' 
                        ? 'text-emerald-700' 
                        : ward8Status === 'In Progress' 
                        ? 'text-amber-700' 
                        : 'text-red-700'
                    }`}>
                      {ward8Status === 'Resolved'
                        ? '✅ SYSTEM ALERT RECTIFIED: SLA RESPONSE RATE RESTORED'
                        : ward8Status === 'In Progress'
                        ? '📋 WORK IN PROGRESS: RESOURCE ALLOCATED'
                        : '⚠️ System Alert: CRITICAL DELAY DETECTED'}
                    </span>
                    
                    {ward8Status === 'Resolved' ? (
                      <p className="text-sm font-black tracking-tight leading-snug">
                        SLA response rates for South Mission have been fully restored to 100%! The emergency issue '{ward8Issue.title}' has been successfully resolved.
                      </p>
                    ) : ward8Status === 'In Progress' ? (
                      <p className="text-sm font-black tracking-tight leading-snug">
                        Contractor Crew #12 is currently deployed on-site in Ward 8 addressing the heavy sewer blockages. High-pressure pumps are fully active.
                      </p>
                    ) : (
                      <p className="text-sm font-black tracking-tight leading-snug">
                        System Alert: Ward 8 requires immediate resource allocation. Response rate has fallen below the 15% critical threshold for 14 consecutive days.
                      </p>
                    )}

                    {ward8Status === 'Resolved' ? (
                      <p className="text-[11px] text-emerald-800 font-medium">
                        Verification reward points (+10 pts) and report completion points (+50 pts) have been successfully processed for the local community!
                      </p>
                    ) : ward8Status === 'In Progress' ? (
                      <p className="text-[11px] text-amber-800 font-medium">
                        Next Step: Once the site cleanup is finalized, click the button to authorize full resolution and clear the SLA warning.
                      </p>
                    ) : (
                      <p className="text-[11px] text-red-800 font-medium">
                        Recommendation: Re-route active contractor crews from Central Core to South Mission to address the unresolved public utilities and waste reports.
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Buttons based on status */}
                <div className="shrink-0 w-full md:w-auto flex justify-end">
                  {ward8Status === 'Resolved' ? (
                    <button
                      onClick={() => setDismissedAlert(true)}
                      className="text-xs font-mono font-black uppercase text-white bg-emerald-600 hover:bg-emerald-700 border-2 border-black py-1.5 px-3.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition cursor-pointer"
                    >
                      Clear Notification
                    </button>
                  ) : ward8Status === 'In Progress' ? (
                    <button
                      disabled={reallocating}
                      onClick={async () => {
                        setReallocating(true);
                        try {
                          const res = await fetch(`/api/issues/${ward8Issue.id}/status`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              status: 'Resolved',
                              updater: 'Senior Maintenance Engineer',
                              note: 'Crew #12 completed deep clog removal and high-pressure washing. Sewer flow restored under optimal SLA metrics.'
                            })
                          });
                          if (res.ok && onRefreshData) {
                            onRefreshData();
                          }
                        } catch (e) {
                          console.error(e);
                        } finally {
                          setReallocating(false);
                        }
                      }}
                      className="text-xs font-mono font-black uppercase text-black bg-amber-300 hover:bg-amber-400 border-2 border-black py-1.5 px-3.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition cursor-pointer disabled:opacity-50"
                    >
                      {reallocating ? 'Resolving...' : '⚡ Resolve SLA Delay'}
                    </button>
                  ) : (
                    <button
                      disabled={reallocating}
                      onClick={async () => {
                        setReallocating(true);
                        try {
                          const res = await fetch('/api/wards/reallocate-crews', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ toWard: 'Ward 8 - South Mission' })
                          });
                          if (res.ok && onRefreshData) {
                            onRefreshData();
                          }
                        } catch (e) {
                          console.error(e);
                        } finally {
                          setReallocating(false);
                        }
                      }}
                      className="text-xs font-mono font-black uppercase text-white bg-red-650 hover:bg-red-700 border-2 border-black py-1.5 px-3.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition cursor-pointer disabled:opacity-50"
                    >
                      {reallocating ? 'Re-routing...' : '👉 Re-route Crews'}
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
          {/* Overview stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="brutalist-card p-6 flex items-center justify-between bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              id="stat-total"
            >
              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">Total Active Reports</span>
                <div className="flex items-baseline space-x-2">
                  <span className="text-4xl font-black text-[#121212] font-mono leading-none">{activeIssuesCount}</span>
                  <span className="text-xs font-mono text-slate-500">/ {total - spam} total</span>
                </div>
              </div>
              <div className="bg-yellow-300 p-3 border-2 border-black text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <Activity className="w-6 h-6 stroke-[2.5]" />
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05 }}
              className="brutalist-card p-6 flex items-center justify-between bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              id="stat-resolution"
            >
              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">Resolution Rate</span>
                <div className="flex items-baseline space-x-2">
                  <span className="text-4xl font-black text-emerald-600 font-mono leading-none">{resolutionRate}%</span>
                  <span className="text-xs font-mono text-slate-500">{resolved} resolved</span>
                </div>
              </div>
              <div className="bg-emerald-400 p-3 border-2 border-black text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="brutalist-card p-6 flex items-center justify-between bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              id="stat-validating"
            >
              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">Community Validating</span>
                <div className="flex items-baseline space-x-2">
                  <span className="text-4xl font-black text-amber-500 font-mono leading-none">{validating}</span>
                  <span className="text-xs font-mono text-slate-500">{approved} approved</span>
                </div>
              </div>
              <div className="bg-blue-300 p-3 border-2 border-black text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <Clock className="w-6 h-6 stroke-[2.5]" />
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.15 }}
              className="brutalist-card p-6 flex items-center justify-between bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              id="stat-engagement"
            >
              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">Total Upvotes Given</span>
                <div className="flex items-baseline space-x-2">
                  <span className="text-4xl font-black text-indigo-600 font-mono leading-none">
                    {issues.reduce((acc, curr) => acc + (curr.status !== 'Spam' ? curr.upvotes : 0), 0)}
                  </span>
                  <span className="text-xs font-mono text-slate-500">active citizens</span>
                </div>
              </div>
              <div className="bg-purple-300 p-3 border-2 border-black text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <Users className="w-6 h-6 stroke-[2.5]" />
              </div>
            </motion.div>
          </div>

          {/* Main Charts & Ward Heatmaps Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Category breakdown (SVG bar chart) */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="brutalist-card p-6 space-y-4 bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              id="category-chart"
            >
              <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                <div className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5" />
                  <h3 className="font-black font-display text-base uppercase tracking-tight">Active Categories Distribution</h3>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500">Count / Category</span>
              </div>

              {categories.length === 0 ? (
                <div className="h-[200px] flex items-center justify-center text-slate-500 text-sm font-mono">
                  No active reports available for analytics.
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  {categories.map((cat) => {
                    const percentage = (cat.count / maxCategoryCount) * 100;
                    return (
                      <div key={cat.name} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-[#121212] uppercase tracking-wide">{cat.name}</span>
                          <span className="font-mono font-black text-black">{cat.count}</span>
                        </div>
                        <div className="w-full h-5 bg-white border-2 border-black overflow-hidden flex shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className={`h-full border-r-2 border-black ${getCategoryColor(cat.name)}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>

            {/* Simulated Heatmap / Ward Performance */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="brutalist-card p-6 space-y-4 bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              id="ward-heatmap"
            >
              <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-black font-display text-base uppercase tracking-tight">Ward Response Rate Heatmap</h3>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500">Performance Index</span>
              </div>

              <div className="space-y-4 pt-1">
                {wards.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No geographic data logged.</p>
                ) : (
                  wards.map(ward => (
                    <div 
                      key={ward.name} 
                      className={`p-3 border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] space-y-2 ${
                        ward.isNeglected ? 'bg-rose-50/50' : 'bg-slate-50/20'
                      }`}
                    >
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center space-x-1.5">
                          <span className="font-bold text-slate-800">{ward.name}</span>
                          {ward.isNeglected && (
                            <span className="text-[8px] bg-red-600 text-white font-bold px-1.5 py-0.2 rounded uppercase animate-pulse">NEGLECTED ZONE</span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-slate-500">
                          {ward.resolved}/{ward.total} solved ({ward.resolutionRate}%)
                        </span>
                      </div>

                      <div className="w-full bg-slate-200 h-3 border border-black rounded-none overflow-hidden">
                        <div 
                          className={`h-full border-r border-black transition-all duration-500 ${
                            ward.resolutionRate >= 70 
                              ? 'bg-emerald-400' 
                              : ward.resolutionRate >= 40 
                              ? 'bg-amber-300' 
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${ward.resolutionRate}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>

          {/* Hot Community Issues */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="brutalist-card p-6 space-y-4 bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
            id="community-watch"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b-2 border-black gap-2">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-black" />
                <h3 className="font-black font-display text-base uppercase tracking-tight">Community Spotlight (High Voting Action)</h3>
              </div>
              <span className="text-xs font-mono font-bold text-slate-500">Issues awaiting validation threshold (5 upvotes)</span>
            </div>

            {hotIssues.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm font-mono">
                No hot pending issues at the moment. Excellent community coverage!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {hotIssues.map(issue => (
                  <div 
                    key={issue.id}
                    onClick={() => onSelectIssue(issue)}
                    className="group border-2 border-black rounded-none p-5 space-y-3 cursor-pointer shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 hover:-translate-x-0.5 transition bg-white"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-mono bg-yellow-300 border border-black px-2 py-0.5 text-black font-black uppercase tracking-wider">
                        {issue.category}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 ${getUrgencyTextColor(issue.urgency)}`}>
                        {issue.urgency}
                      </span>
                    </div>
                    <h4 className="font-black text-black text-sm group-hover:underline font-display line-clamp-2 leading-tight">
                      {issue.title}
                    </h4>
                    <p className="text-xs text-slate-650 line-clamp-3 leading-relaxed">
                      {issue.description}
                    </p>
                    {issue.imageUrl && (
                      <div className="h-28 w-full border-2 border-black rounded-none overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
                        <img src={issue.imageUrl} alt={issue.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        {issue.status === 'Resolved' && (
                          <span className="absolute bottom-2 right-2 bg-emerald-500 border border-black text-white font-black font-mono text-[9px] px-1.5 py-0.5 uppercase shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
                            Solved ✓
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 text-xs border-t-2 border-slate-100">
                      <div className="flex items-center space-x-1 text-slate-500">
                        <span className="font-mono text-black font-black">{issue.upvotes}</span>
                        <span className="font-mono">upvotes</span>
                      </div>
                      <span className="text-[10px] text-black font-black uppercase tracking-wider hover:underline">View Plan →</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="brutalist-card p-6 bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
        >
          <div className="flex items-center justify-between pb-4 border-b-2 border-black">
            <div className="flex items-center space-x-2">
              <Award className="w-6 h-6 text-yellow-500" />
              <h3 className="font-black font-display text-lg uppercase tracking-tight">Contributor Leaderboard</h3>
            </div>
            <span className="text-xs font-mono text-slate-500">Points & Badges updated live</span>
          </div>

          <p className="text-xs text-slate-500 pt-3 pb-5">
            Earn points and digital badges by filing verified reports (+25 pts), upvoting/verifying reports (+10 pts), submitting helpful comment discussions (+5 pts), or when your reports get successfully resolved by municipal crews (+50 pts)!
          </p>

          {/* Action Box to maintain Gold Badge */}
          <div className="border-4 border-black bg-amber-50 text-black p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6" id="maintain-gold-card">
            <div className="flex items-center space-x-3 text-xs">
              <Award className="w-5 h-5 text-amber-500 shrink-0 stroke-[2.5]" />
              <div>
                <span className="font-black uppercase tracking-wider block font-mono text-amber-800">⚠️ MAINTAIN YOUR STATUS</span>
                <p className="text-slate-700 font-medium mt-0.5">
                  Verify 1 more issue in your neighborhood to maintain your <span className="font-black text-amber-700">Gold Status badge</span>!
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-black uppercase text-black bg-yellow-300 border-2 border-black py-1 px-2.5 shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)] select-none">
              Verify 1 more issue
            </span>
          </div>

          <div className="space-y-4">
            {contributors.map((contrib, idx) => {
              const isYou = contrib.email === 'sriskms786@gmail.com';
              return (
                <div 
                  key={contrib.id} 
                  className={`p-4 border-2 border-black flex items-center justify-between shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition ${
                    isYou ? 'bg-indigo-50/50 border-indigo-600 ring-1 ring-indigo-600/20' : 'bg-slate-50/20'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <span className="font-mono font-black text-lg text-slate-400 w-6">#{idx + 1}</span>
                    <img 
                      src={contrib.avatarUrl} 
                      alt={contrib.name} 
                      className="w-10 h-10 rounded-full border border-black object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-slate-800">{contrib.name}</span>
                        {isYou && (
                          <span className="text-[8px] bg-indigo-600 text-white font-bold px-1.5 py-0.2 rounded uppercase">YOU</span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono block">{contrib.email}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6">
                    <div className="text-right hidden sm:block">
                      <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Reports / Votes</span>
                      <span className="text-xs font-mono font-bold text-slate-700">
                        {contrib.reportsCount} Reports • {contrib.verificationsCount} Votes
                      </span>
                    </div>

                    <div className="text-center">
                      <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${getBadgeColor(contrib.badge)}`}>
                        {contrib.badge}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono font-black text-black block">{contrib.points} PTS</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {activeTab === 'crowdfunds' && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="brutalist-card p-6 bg-white rounded-none border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
        >
          <div className="flex items-center justify-between pb-4 border-b-2 border-black">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-6 h-6 text-amber-500" />
              <h3 className="font-black font-display text-lg uppercase tracking-tight">Active Neighborhood Crowdfunding Campaigns</h3>
            </div>
            <span className="text-xs font-mono text-slate-500">Neighborhood Self-Improvement micro-grants</span>
          </div>

          <p className="text-xs text-slate-500 pt-3 pb-5">
            Neighbors can pledge micro-funds directly for small-scale community improvements (e.g., procurement of high-grade asphalt mix, smart lighting kits, park benches) to speed up repairs. Pledging rewards points toward your leaderboard status!
          </p>

          {crowdfundingCampaigns.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-lg">
              <p className="text-sm text-slate-500 italic">No active crowdfunding campaigns on current reports. Excellent government response times!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {crowdfundingCampaigns.map(issue => {
                const campaign = issue.crowdfund!;
                const percent = Math.min(100, Math.round((campaign.raisedAmount / campaign.targetAmount) * 100));
                return (
                  <div 
                    key={issue.id} 
                    className="p-5 border-2 border-black bg-white flex flex-col justify-between shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] transition"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>CAMP-#{issue.id}</span>
                        <span className="font-bold text-indigo-600 uppercase tracking-wider">{issue.category}</span>
                      </div>
                      <h4 className="font-black text-slate-800 text-sm">{issue.title}</h4>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{issue.description}</p>
                      
                      <div className="bg-slate-50 p-3.5 border border-black space-y-2.5 rounded-none mt-2">
                        <div className="flex justify-between text-xs font-medium">
                          <span>Material Needed:</span>
                          <span className="font-bold text-slate-700">{campaign.itemNeeded}</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-mono text-slate-500">
                            <span>${campaign.raisedAmount} raised</span>
                            <span>Goal: ${campaign.targetAmount} ({percent}%)</span>
                          </div>
                          <div className="w-full bg-slate-200 h-2 border border-black">
                            <div className="bg-amber-500 h-full border-r border-black" style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 mt-3 border-t border-slate-100">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">{campaign.backerCount} Neighbors Backed</span>
                      <button 
                        onClick={() => onSelectIssue(issue)}
                        className="py-1.5 px-3 border border-black bg-yellow-300 text-black hover:bg-yellow-400 text-xs font-bold transition flex items-center space-x-1"
                      >
                        <span>Chip In / Details →</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {activeTab === 'insight-lab' && (
        <div className="space-y-8">
          
          {/* Top Tri-Color Title bar */}
          <div className="border-4 border-black bg-white dark:bg-[#121824] p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)] relative overflow-hidden">
            {/* Elegant Tri-color background stripe inside card */}
            <div className="absolute top-0 left-0 right-0 h-2 flex">
              <div className="flex-1 bg-[#FF9933]" />
              <div className="w-16 bg-white" />
              <div className="flex-1 bg-[#138808]" />
            </div>
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
                  <h3 className="font-black font-display text-xl uppercase tracking-tight text-slate-900 dark:text-white">AI Insight Lab & Database Architecture</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Comprehensive systems diagnosis of delayed zones paired with relational schema modeling & SQL analytics.
                </p>
              </div>
              <span className="text-[10px] font-mono font-black uppercase text-white bg-blue-900 border-2 border-black py-1 px-2.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] select-none">
                SIMULATOR v1.1 ACTIVE
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* COLUMN 1: AI INSIGHT LAB REPORT */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="lg:col-span-5 brutalist-card p-6 bg-white dark:bg-[#121824] rounded-none border-4 border-black dark:border-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)] flex flex-col justify-between space-y-6"
            >
              <div>
                <div className="flex items-center space-x-2 pb-4 border-b-2 border-black dark:border-slate-700">
                  <Cpu className="w-6 h-6 text-[#FF9933]" />
                  <h4 className="font-black font-display text-md uppercase tracking-tight text-slate-900 dark:text-white">AI Intel Report: Ward-15 Bottleneck</h4>
                </div>

                <div className="space-y-4 pt-4">
                  {/* Warning strip */}
                  <div className="bg-amber-50 dark:bg-amber-950/30 border-2 border-amber-500 p-3 text-xs text-amber-900 dark:text-amber-300 font-medium leading-relaxed">
                    ⚠️ <span className="font-black">DIAGNOSIS:</span> Ward 15 (Central Core) has fallen to <span className="font-black text-red-600 dark:text-red-400">0% SLA Resolution Rate</span> this week. CivicPulse AI model analyzed ticket volume and discovered systemic bottlenecks:
                  </div>

                  {/* Insight bullet 1 */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-black uppercase text-[#FF9933]">01. Historic Infrastructure Stress</span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      Commercial plumbing conduits in Central Core are vintage 1968. Extreme underground vibration from heavy metro rail transit accelerates pipe joint micro-fracturing, leading to frequent utility failures.
                    </p>
                  </div>

                  {/* Insight bullet 2 */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-black uppercase text-blue-500">02. Daytime Density Explosion</span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      While resident voter counts remain low, Ward 15 daytime commuter load swells by over 380%, flooding sewer networks with volume levels far beyond standard design parameters.
                    </p>
                  </div>

                  {/* Insight bullet 3 */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-black uppercase text-[#138808]">03. Asset Distribution Deficit</span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      Municipal repair depots are allocated based on static zip codes rather than live ticket volume, leaving commercial areas starved of active contractor crews.
                    </p>
                  </div>
                </div>
              </div>

              {/* Proposed Smart Mitigations */}
              <div className="space-y-3 pt-4 border-t-2 border-dashed border-black dark:border-slate-700">
                <h5 className="font-black text-xs uppercase tracking-tight text-slate-900 dark:text-white">Recommended AI Corrective Plan:</h5>
                <div className="grid grid-cols-1 gap-2.5">
                  <div className="bg-orange-50/50 dark:bg-orange-950/10 border border-[#FF9933] p-2.5 text-[11px] flex items-start space-x-2">
                    <div className="w-4 h-4 rounded-full bg-[#FF9933] text-black font-mono font-black text-[9px] flex items-center justify-center shrink-0 mt-0.5">1</div>
                    <span className="text-slate-700 dark:text-slate-300 leading-snug">Deploy <strong>Emergency Contractor Taskforce</strong> from surrounding Ward 22.</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-2.5 text-[11px] flex items-start space-x-2">
                    <div className="w-4 h-4 rounded-full bg-white text-black border border-black font-mono font-black text-[9px] flex items-center justify-center shrink-0 mt-0.5">2</div>
                    <span className="text-slate-700 dark:text-slate-300 leading-snug">Establish <strong>Material Micro-grants</strong> to speed up parts sourcing for minor leaks.</span>
                  </div>
                  <div className="bg-emerald-50/50 dark:bg-emerald-950/10 border border-[#138808] p-2.5 text-[11px] flex items-start space-x-2">
                    <div className="w-4 h-4 rounded-full bg-[#138808] text-white font-mono font-black text-[9px] flex items-center justify-center shrink-0 mt-0.5">3</div>
                    <span className="text-slate-700 dark:text-slate-300 leading-snug">Install <strong>Smart IoT Pressure Sensors</strong> to detect joint distress early.</span>
                  </div>
                </div>
              </div>

            </motion.div>

            {/* COLUMN 2: SQL DATABASE RELATIONAL SCHEMA VIEWER */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="lg:col-span-7 brutalist-card p-6 bg-white dark:bg-[#121824] rounded-none border-4 border-black dark:border-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)] flex flex-col"
            >
              <div className="flex items-center space-x-2 pb-4 border-b-2 border-black dark:border-slate-700">
                <Database className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                <h4 className="font-black font-display text-md uppercase tracking-tight text-slate-900 dark:text-white">Interactive SQL Database Schema</h4>
              </div>

              {/* Selector Tabs for Schema Tables */}
              <div className="flex flex-wrap gap-1.5 mt-4">
                {(['users', 'wards', 'issues', 'upvotes', 'crowdfunds'] as const).map(tbl => (
                  <button
                    key={tbl}
                    onClick={() => setSelectedDbTable(tbl)}
                    className={`text-[10px] font-mono font-black uppercase px-2.5 py-1.5 border border-black transition cursor-pointer ${
                      selectedDbTable === tbl
                        ? 'bg-indigo-600 text-white shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)]'
                        : 'bg-slate-100 dark:bg-[#1c2331] text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {tbl}
                  </button>
                ))}
              </div>

              {/* Render Selected Table Columns */}
              <div className="bg-slate-50 dark:bg-slate-900 p-4 border-2 border-black dark:border-slate-700 mt-4 overflow-x-auto">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead>
                    <tr className="border-b border-black dark:border-slate-700 text-slate-400 font-bold uppercase">
                      <th className="pb-1.5 pr-4">Column Name</th>
                      <th className="pb-1.5 pr-4">Data Type</th>
                      <th className="pb-1.5">Constraints & Meta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDbTable === 'users' && (
                      <>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-600 dark:text-indigo-400">id</td><td className="py-2 text-slate-500">UUID</td><td className="py-2 text-slate-600 dark:text-slate-300">PRIMARY KEY DEFAULT gen_random_uuid()</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">email</td><td className="py-2 text-slate-500">VARCHAR(255)</td><td className="py-2 text-slate-600 dark:text-slate-300">UNIQUE NOT NULL (User Ident)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">points</td><td className="py-2 text-slate-500">INTEGER</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT 0 CHECK (points &gt;= 0)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">badge</td><td className="py-2 text-slate-500">VARCHAR(50)</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT 'Bronze Ranger'</td></tr>
                        <tr><td className="py-2 font-bold text-slate-800 dark:text-slate-200">avatar_url</td><td className="py-2 text-slate-500">VARCHAR(512)</td><td className="py-2 text-slate-600 dark:text-slate-300">Nullable Gravatar or Google URL</td></tr>
                      </>
                    )}
                    {selectedDbTable === 'wards' && (
                      <>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-600 dark:text-indigo-400">id</td><td className="py-2 text-slate-500">SERIAL</td><td className="py-2 text-slate-600 dark:text-slate-300">PRIMARY KEY</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">name</td><td className="py-2 text-slate-500">VARCHAR(100)</td><td className="py-2 text-slate-600 dark:text-slate-300">UNIQUE NOT NULL (e.g., 'Ward 15')</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">commissioner</td><td className="py-2 text-slate-500">VARCHAR(150)</td><td className="py-2 text-slate-600 dark:text-slate-300">Nullable Ward Commissioner name</td></tr>
                        <tr><td className="py-2 font-bold text-slate-800 dark:text-slate-200">resolution_rate</td><td className="py-2 text-slate-500">NUMERIC(5,2)</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT 100.00 (Live KPI)</td></tr>
                      </>
                    )}
                    {selectedDbTable === 'issues' && (
                      <>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-600 dark:text-indigo-400">id</td><td className="py-2 text-slate-500">UUID</td><td className="py-2 text-slate-600 dark:text-slate-300">PRIMARY KEY DEFAULT gen_random_uuid()</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">title</td><td className="py-2 text-slate-500">VARCHAR(200)</td><td className="py-2 text-slate-600 dark:text-slate-300">NOT NULL (Title of public hazard)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">description</td><td className="py-2 text-slate-500">TEXT</td><td className="py-2 text-slate-600 dark:text-slate-300">Detailed explanation</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">category</td><td className="py-2 text-slate-500">VARCHAR(50)</td><td className="py-2 text-slate-600 dark:text-slate-300">NOT NULL (Water/Roads/Safety)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">urgency</td><td className="py-2 text-slate-500 font-mono">VARCHAR(20)</td><td className="py-2 text-slate-600 dark:text-slate-300">NOT NULL (Critical/High/Medium/Low)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">status</td><td className="py-2 text-slate-500">VARCHAR(30)</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT 'Reported'</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">upvotes</td><td className="py-2 text-slate-500">INTEGER</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT 0</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-650 dark:text-indigo-400">ward_name</td><td className="py-2 text-slate-500">VARCHAR(100)</td><td className="py-2 text-slate-600 dark:text-slate-300">FOREIGN KEY referencing wards.name</td></tr>
                        <tr><td className="py-2 font-bold text-slate-800 dark:text-slate-200">created_at</td><td className="py-2 text-slate-500">TIMESTAMP</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT NOW()</td></tr>
                      </>
                    )}
                    {selectedDbTable === 'upvotes' && (
                      <>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-600 dark:text-indigo-400">id</td><td className="py-2 text-slate-500">SERIAL</td><td className="py-2 text-slate-600 dark:text-slate-300">PRIMARY KEY</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">user_email</td><td className="py-2 text-slate-500">VARCHAR(255)</td><td className="py-2 text-slate-600 dark:text-slate-300">NOT NULL (References users.email)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-650 dark:text-indigo-400">issue_id</td><td className="py-2 text-slate-500">UUID</td><td className="py-2 text-slate-600 dark:text-slate-300">FOREIGN KEY referencing issues.id ON DELETE CASCADE</td></tr>
                        <tr><td className="py-2 font-bold text-slate-800 dark:text-slate-200">created_at</td><td className="py-2 text-slate-500">TIMESTAMP</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT NOW()</td></tr>
                      </>
                    )}
                    {selectedDbTable === 'crowdfunds' && (
                      <>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-600 dark:text-indigo-400">id</td><td className="py-2 text-slate-500">SERIAL</td><td className="py-2 text-slate-600 dark:text-slate-300">PRIMARY KEY</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-indigo-650 dark:text-indigo-400">issue_id</td><td className="py-2 text-slate-500">UUID</td><td className="py-2 text-slate-600 dark:text-slate-300">FOREIGN KEY referencing issues.id ON DELETE CASCADE (UNIQUE)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">target_amount</td><td className="py-2 text-slate-500">NUMERIC(10,2)</td><td className="py-2 text-slate-600 dark:text-slate-300">NOT NULL (e.g., 150.00)</td></tr>
                        <tr className="border-b border-dashed border-slate-200 dark:border-slate-800"><td className="py-2 font-bold text-slate-800 dark:text-slate-200">raised_amount</td><td className="py-2 text-slate-500">NUMERIC(10,2)</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT 0.00</td></tr>
                        <tr><td className="py-2 font-bold text-slate-800 dark:text-slate-200">backer_count</td><td className="py-2 text-slate-500">INTEGER</td><td className="py-2 text-slate-600 dark:text-slate-300">DEFAULT 0</td></tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>

              {/* LIVE SQL QUERY DEMONSTRATOR SECTION */}
              <div className="mt-6 border-t-2 border-slate-250 dark:border-slate-700 pt-5 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div className="flex items-center space-x-2">
                    <Code className="w-5 h-5 text-emerald-600" />
                    <span className="font-black text-xs uppercase tracking-tight text-slate-850 dark:text-slate-200">Select SQL Query Preset:</span>
                  </div>
                  <select
                    value={selectedSqlQuery}
                    onChange={(e) => setSelectedSqlQuery(e.target.value)}
                    className="text-xs font-mono font-bold bg-white dark:bg-slate-950 border-2 border-black p-1.5 focus:outline-none focus:ring-0 cursor-pointer text-slate-850 dark:text-white"
                  >
                    <option value="ward_15_pending">🔍 Find Ward 15's Pending Critical Issues</option>
                    <option value="gold_contributors">🏆 Get Gold Rank Contributors</option>
                    <option value="backed_crowdfunds">💰 List Fully Backed Crowdfunds</option>
                  </select>
                </div>

                {/* SQL Code Terminal Screen */}
                <div className="bg-[#1e1e1e] border-2 border-black p-4 text-xs font-mono text-emerald-400 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] rounded-none">
                  <div className="flex justify-between text-[10px] text-neutral-500 border-b border-neutral-800 pb-1.5 mb-2.5">
                    <span>Query Editor Console</span>
                    <span className="text-yellow-500">PostgreSQL 16.2</span>
                  </div>
                  {selectedSqlQuery === 'ward_15_pending' && (
                    <pre className="whitespace-pre-wrap leading-relaxed text-slate-200">
                      <span className="text-indigo-400 font-bold">SELECT</span> i.id, i.title, i.urgency, i.status, w.name <span className="text-indigo-400 font-bold">AS</span> ward_name<br/>
                      <span className="text-indigo-400 font-bold">FROM</span> issues i<br/>
                      <span className="text-indigo-400 font-bold">JOIN</span> wards w <span className="text-indigo-400 font-bold">ON</span> i.ward_id = w.id<br/>
                      <span className="text-indigo-400 font-bold">WHERE</span> w.name <span className="text-indigo-400 font-bold">LIKE</span> <span className="text-amber-400">'%Ward 15%'</span> <span className="text-indigo-400 font-bold">AND</span> i.status != <span className="text-amber-400">'Resolved'</span><br/>
                      <span className="text-indigo-400 font-bold">ORDER BY CASE</span> i.urgency<br/>
                      &nbsp;&nbsp;<span className="text-indigo-400 font-bold">WHEN</span> <span className="text-amber-400">'Critical'</span> <span className="text-indigo-400 font-bold">THEN</span> 1<br/>
                      &nbsp;&nbsp;<span className="text-indigo-400 font-bold">WHEN</span> <span className="text-amber-400">'High'</span> <span className="text-indigo-400 font-bold">THEN</span> 2<br/>
                      &nbsp;&nbsp;<span className="text-indigo-400 font-bold">ELSE</span> 3<br/>
                      <span className="text-indigo-400 font-bold">END</span>;
                    </pre>
                  )}
                  {selectedSqlQuery === 'gold_contributors' && (
                    <pre className="whitespace-pre-wrap leading-relaxed text-slate-200">
                      <span className="text-indigo-400 font-bold">SELECT</span> name, email, points, badge<br/>
                      <span className="text-indigo-400 font-bold">FROM</span> users<br/>
                      <span className="text-indigo-400 font-bold">WHERE</span> badge = <span className="text-amber-400">'Gold Contributor'</span><br/>
                      <span className="text-indigo-400 font-bold">ORDER BY</span> points <span className="text-indigo-400 font-bold">DESC</span>;
                    </pre>
                  )}
                  {selectedSqlQuery === 'backed_crowdfunds' && (
                    <pre className="whitespace-pre-wrap leading-relaxed text-slate-200">
                      <span className="text-indigo-400 font-bold">SELECT</span> i.title, c.target_amount, c.raised_amount, c.backer_count<br/>
                      <span className="text-indigo-400 font-bold">FROM</span> crowdfunds c<br/>
                      <span className="text-indigo-400 font-bold">JOIN</span> issues i <span className="text-indigo-400 font-bold">ON</span> c.issue_id = i.id<br/>
                      <span className="text-indigo-400 font-bold">WHERE</span> c.raised_amount &gt;= c.target_amount;
                    </pre>
                  )}
                </div>

                {/* Returned result set dataset table */}
                <div className="space-y-2">
                  <span className="font-bold text-[10px] font-mono text-slate-400 block uppercase">Returned Result Set:</span>
                  <div className="border-2 border-black bg-neutral-150 dark:bg-slate-900 p-3 text-xs font-mono overflow-x-auto text-slate-850 dark:text-slate-200">
                    {selectedSqlQuery === 'ward_15_pending' && (
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-black text-slate-500 uppercase text-[9px] font-black pb-1">
                            <th className="pr-4 pb-1">id</th>
                            <th className="pr-4 pb-1">title</th>
                            <th className="pr-4 pb-1">urgency</th>
                            <th className="pb-1">status</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-dashed border-slate-300 dark:border-slate-800">
                            <td className="py-2 text-slate-400 truncate max-w-16">7f3b890a</td>
                            <td className="py-2 font-bold text-red-650">Water Main Leak on Commercial Lane</td>
                            <td className="py-2"><span className="px-2 py-0.5 bg-amber-400 text-black font-black text-[9px]">HIGH</span></td>
                            <td className="py-2 text-amber-600 font-black">Approved</td>
                          </tr>
                          <tr>
                            <td className="py-2 text-slate-400 truncate max-w-16">b19a77cf</td>
                            <td className="py-2 font-bold text-blue-650">Streetlight Blackout behind Metro Gate 2</td>
                            <td className="py-2"><span className="px-2 py-0.5 bg-blue-300 text-black font-black text-[9px]">MEDIUM</span></td>
                            <td className="py-2 text-amber-600 font-black">Approved</td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                    {selectedSqlQuery === 'gold_contributors' && (
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-black text-slate-500 uppercase text-[9px] font-black pb-1">
                            <th className="pr-4 pb-1">name</th>
                            <th className="pr-4 pb-1">email</th>
                            <th className="pr-4 pb-1">points</th>
                            <th className="pb-1">badge</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-dashed border-slate-300 dark:border-slate-800">
                            <td className="py-2 font-bold">sriskms786</td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">sriskms786@gmail.com</td>
                            <td className="py-2 font-black text-[#138808]">1,420 PTS</td>
                            <td className="py-2"><span className="px-2 py-0.5 bg-yellow-300 text-black font-black text-[9px]">GOLD CONTRIBUTOR</span></td>
                          </tr>
                          <tr>
                            <td className="py-2 font-bold">Priya Sharma</td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">priya.sharma@gmail.co.in</td>
                            <td className="py-2 font-black text-slate-700">950 PTS</td>
                            <td className="py-2"><span className="px-2 py-0.5 bg-yellow-300 text-black font-black text-[9px]">GOLD CONTRIBUTOR</span></td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                    {selectedSqlQuery === 'backed_crowdfunds' && (
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-black text-slate-500 uppercase text-[9px] font-black pb-1">
                            <th className="pr-4 pb-1">title</th>
                            <th className="pr-4 pb-1">target_amount</th>
                            <th className="pr-4 pb-1">raised_amount</th>
                            <th className="pb-1">backer_count</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="py-2 font-bold">Oakwood Creek Bed Clean-Up Campaign</td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">$150.00</td>
                            <td className="py-2 font-black text-[#138808]">$150.00</td>
                            <td className="py-2 font-black">3 Neighbors</td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

              </div>

            </motion.div>

          </div>

        </div>
      )}

    </div>
  );
}
