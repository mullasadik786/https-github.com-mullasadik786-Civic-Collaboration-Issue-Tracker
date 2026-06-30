import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Issue } from '../types';
import { RefreshCw, Play, Zap, Check, AlertCircle, Sparkles, Building2, HelpCircle } from 'lucide-react';

interface SimulationPanelProps {
  issues: Issue[];
  onRefreshData: () => void;
  onSelectIssue: (issue: Issue) => void;
}

export default function SimulationPanel({ issues, onRefreshData, onSelectIssue }: SimulationPanelProps) {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedSimIssueId, setSelectedSimIssueId] = useState<string>('');

  const triggerReseed = async () => {
    setLoading(true);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/issues/seed', { method: 'POST' });
      if (res.ok) {
        setSuccessMsg('Database successfully re-seeded with 3 high-fidelity community issues!');
        onRefreshData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const simulateUpvotes = async () => {
    if (!selectedSimIssueId) return;
    setLoading(true);
    setSuccessMsg(null);
    try {
      const target = issues.find(i => i.id === selectedSimIssueId);
      if (!target) return;

      // Upvote 5 times to trigger state shift
      for (let i = 0; i < 5; i++) {
        await fetch(`/api/issues/${selectedSimIssueId}/vote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'up', voterEmail: `simulated.citizen.${i}@community.org` })
        });
      }

      setSuccessMsg(`Accelerated upvoting! Added 5 community validation upvotes. Check issue status; if it reached 5, it auto-approved.`);
      onRefreshData();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const simulateProgress = async () => {
    if (!selectedSimIssueId) return;
    setLoading(true);
    setSuccessMsg(null);
    try {
      const target = issues.find(i => i.id === selectedSimIssueId);
      if (!target) return;

      let nextStatus = 'In Progress';
      let updater = 'District Maintenance Crew';
      let note = 'Safety barricades deployed and site inspections complete. Paving materials dispatched.';

      if (target.status === 'Approved') {
        nextStatus = 'In Progress';
        updater = 'District Public Works Inspector';
        note = 'Work order dispatched. Safety barriers erected on site. Crew mobilization in progress.';
      } else if (target.status === 'In Progress') {
        nextStatus = 'Resolved';
        updater = 'Senior Maintenance Engineer';
        note = 'Site fully restored. Conducted final durability tests. Quality standard verified. Re-opened lane/site.';
      } else if (target.status === 'Validating') {
        nextStatus = 'Approved';
        updater = 'City Council Review Team';
        note = 'Manually fast-tracked and approved for priority municipal action following safety reviews.';
      } else {
        nextStatus = 'Resolved';
        updater = 'District Response Squad';
        note = 'Simulated resolution completed successfully.';
      }

      const res = await fetch(`/api/issues/${selectedSimIssueId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, updater, note })
      });

      if (res.ok) {
        setSuccessMsg(`Official Progress Simulated: ${target.title} moved to [${nextStatus}]!`);
        onRefreshData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const triggerBulkStressTest = async () => {
    setLoading(true);
    setSuccessMsg(null);
    
    const bulkIssues = [
      {
        title: 'Leaking Fire Hydrant wasting water',
        description: 'A fire hydrant near 12th & Harrison has a slow but steady high-pressure leak, spraying water onto the sidewalk and flooding the gutter for the last 48 hours.',
        category: 'Water & Utilities',
        urgency: 'Medium',
        address: '1190 Harrison St, San Francisco, CA'
      },
      {
        title: 'Trash pile dumping near Elementary playground',
        description: 'Large pile of black yard waste bags and household furniture has been dumped right on the sidewalk adjoining the local school yard, blocking wheelchair access.',
        category: 'Waste & Sanitation',
        urgency: 'High',
        address: '450 Pine Ave, San Francisco, CA'
      },
      {
        title: 'Overgrown oak branches blocking speed sign',
        description: 'Heavy oak tree limbs are completely covering the 25mph school zone speed warning sign, creating a safety hazard for oncoming drivers.',
        category: 'Parks & Environment',
        urgency: 'Medium',
        address: 'Oakwood Rd & Crestview, San Francisco, CA'
      }
    ];

    try {
      for (const item of bulkIssues) {
        await fetch('/api/issues', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...item,
            reportedBy: 'stress.tester@civictech.org'
          })
        });
      }
      setSuccessMsg(`Simulated Bulk Stress-Test: Submitted 3 new civic complaints! Gemini AI is classifying, checking legitimacy, and establishing sequential plans in parallel.`);
      onRefreshData();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 text-slate-100 p-8 rounded-2xl border border-slate-800 space-y-8" id="simulation-bench">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-indigo-400">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-bold text-lg tracking-tight">Civic Automation Simulation & Test Bench</h3>
          </div>
          <p className="text-xs text-slate-400">
            Simulate community activities, accelerate voting consensus, triggers municipal progress, or reset the system.
          </p>
        </div>
        <button
          onClick={triggerReseed}
          disabled={loading}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition duration-150 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Reset & Seed Database</span>
        </button>
      </div>

      {successMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-950/50 border border-emerald-800/80 p-4 rounded-xl flex items-start space-x-3 text-emerald-200 text-xs"
        >
          <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
          <p>{successMsg}</p>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Community & Official Action Simulator */}
        <div className="space-y-5 bg-slate-950 p-6 rounded-xl border border-slate-800">
          <div className="flex items-center space-x-2 text-indigo-400">
            <Zap className="w-4.5 h-4.5" />
            <h4 className="text-sm font-semibold text-slate-200">Interactive Escalation Simulator</h4>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Select an active issue to simulate collective citizen votes or official municipal progress step-by-step:
          </p>

          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-400 pb-1.5">Target Active Issue</label>
              <select
                value={selectedSimIssueId}
                onChange={(e) => {
                  setSelectedSimIssueId(e.target.value);
                  const found = issues.find(i => i.id === e.target.value);
                  if (found) onSelectIssue(found);
                }}
                className="w-full bg-slate-900 border border-slate-750 text-slate-200 text-xs rounded-lg p-2.5 focus:outline-hidden focus:border-indigo-500"
              >
                <option value="">-- Choose an Issue --</option>
                {issues
                  .filter(i => i.status !== 'Spam')
                  .map(i => (
                    <option key={i.id} value={i.id}>
                      [{i.status}] {i.title.substring(0, 45)}... ({i.upvotes} upvotes)
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                onClick={simulateUpvotes}
                disabled={loading || !selectedSimIssueId}
                className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 text-xs font-semibold py-2.5 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Play className="w-3 h-3 text-indigo-400" />
                <span>Simulate 5 Upvotes</span>
              </button>
              
              <button
                onClick={simulateProgress}
                disabled={loading || !selectedSimIssueId}
                className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 text-xs font-semibold py-2.5 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Building2 className="w-3 h-3 text-emerald-400" />
                <span>Simulate Status Shift</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stress & Parallel Processing Simulator */}
        <div className="space-y-5 bg-slate-950 p-6 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-indigo-400">
              <Sparkles className="w-4.5 h-4.5" />
              <h4 className="text-sm font-semibold text-slate-200">Parallel AI Categorization Engine</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Civic platforms in live trials experience simultaneous incoming reports. Click below to bulk-submit **3 fresh, un-categorized civic issues** instantly.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              If the Gemini API is configured, the server will process all three in parallel, identifying duplicates, verifying safety legitimacy, estimating costs, and auto-assigning city divisions instantly!
            </p>
          </div>

          <div className="pt-4">
            <button
              onClick={triggerBulkStressTest}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold py-3 rounded-lg shadow-sm transition disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              <span>Trigger Bulk Stress-Test</span>
            </button>
          </div>
        </div>
      </div>

      {/* Under-the-hood explainer */}
      <div className="bg-slate-950/60 p-5 rounded-xl border border-slate-800 flex items-start space-x-3 text-[11px] leading-relaxed text-slate-400">
        <HelpCircle className="w-4.5 h-4.5 text-indigo-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-semibold text-slate-200">How The Intelligent Automation Works</span>
          <p>
            1. **Submission Check**: When a citizen submits a report, the server invokes the **Gemini 3.5 Flash** model with a structured JSON output schema.
          </p>
          <p>
            2. **Spam Shield**: If the content is commercial spam or unrelated to local civic issues, the AI rejects it, labels it as "Spam / Filtered" and halts further pipeline costs.
          </p>
          <p>
            3. **Operational Routing**: Legitimate issues are auto-categorized, assigned to corresponding departments (e.g. Roads, Utilities), given dynamic costs, and translated into sequence work steps.
          </p>
          <p>
            4. **Consensus Auto-Approval**: In our system, when validation upvotes from community members hit **5 upvotes**, the platform triggers an automatic state change to "Approved", scheduling action items instantly.
          </p>
        </div>
      </div>
    </div>
  );
}
