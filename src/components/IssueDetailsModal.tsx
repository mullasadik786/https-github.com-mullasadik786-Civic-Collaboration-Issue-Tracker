import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, ThumbsUp, ThumbsDown, MessageSquare, Clock, ShieldCheck, Play, ArrowRight, UserCircle2, CheckCircle, Send, Check, Upload, Sparkles, Wrench } from 'lucide-react';
import { Issue, Comment } from '../types';

interface IssueDetailsModalProps {
  issue: Issue;
  onClose: () => void;
  onVote: (id: string, type: 'up' | 'down') => Promise<void>;
  onAddComment: (id: string, author: string, text: string, role: 'citizen' | 'official', imageUrl?: string | null) => Promise<void>;
  onUpdateStatus?: (id: string, status: string, note: string, resolvedImageUrl?: string) => Promise<void>;
  onCrowdfund?: (id: string, amount: number, name: string, email: string) => Promise<void>;
}

export default function IssueDetailsModal({ issue, onClose, onVote, onAddComment, onUpdateStatus, onCrowdfund }: IssueDetailsModalProps) {
  const [commentText, setCommentText] = useState('');
  const [authorName, setAuthorName] = useState('Local Citizen');
  const [authorRole, setAuthorRole] = useState<'citizen' | 'official'>('citizen');
  const [commentPhoto, setCommentPhoto] = useState<string | null>(null);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const [newStatus, setNewStatus] = useState<string>(issue.status === 'Resolved' ? 'Resolved' : 'In Progress');
  const [resolutionNote, setResolutionNote] = useState<string>('');
  const [resolvedPhoto, setResolvedPhoto] = useState<string | null>(issue.resolvedImageUrl || null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);

  // Crowdfund specific states
  const [pledgeAmount, setPledgeAmount] = useState<number>(25);
  const [backerEmail, setBackerEmail] = useState<string>('sriskms786@gmail.com');
  const [backerName, setBackerName] = useState<string>('Sris K.');
  const [isPledging, setIsPledging] = useState<boolean>(false);

  const handleResolvedImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setResolvedPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCommentImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCommentPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectSimulatedResolvedPhoto = () => {
    let resolvedPresetUrl = '';
    switch (issue.category) {
      case 'Roads & Sidewalks':
        resolvedPresetUrl = 'https://images.unsplash.com/photo-1594818856207-fd121f6c174b?auto=format&fit=crop&w=600&q=80';
        break;
      case 'Waste & Sanitation':
        resolvedPresetUrl = 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=600&q=80';
        break;
      case 'Street Lighting':
        resolvedPresetUrl = 'https://images.unsplash.com/photo-1542640244-7e672d6cef21?auto=format&fit=crop&w=600&q=80';
        break;
      case 'Water & Utilities':
        resolvedPresetUrl = 'https://images.unsplash.com/photo-1581094288338-2314dddb7ecc?auto=format&fit=crop&w=600&q=80';
        break;
      case 'Parks & Environment':
        resolvedPresetUrl = 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=600&q=80';
        break;
      default:
        resolvedPresetUrl = 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=600&q=80';
    }
    setResolvedPhoto(resolvedPresetUrl);
  };

  const handleStatusUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionNote.trim()) {
      alert('Please provide a short resolution or status update note.');
      return;
    }
    if (newStatus === 'Resolved' && !resolvedPhoto) {
      alert('Solving an issue requires providing an after-resolution photo as evidence. Please upload or click "Apply AI-Simulated Resolved Photo".');
      return;
    }

    setIsUpdatingStatus(true);
    try {
      if (onUpdateStatus) {
        await onUpdateStatus(
          issue.id,
          newStatus,
          resolutionNote.trim(),
          newStatus === 'Resolved' ? resolvedPhoto || undefined : undefined
        );
        setResolutionNote('');
        alert(`Issue status successfully updated to "${newStatus}"!`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update issue status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleVoteClick = async (type: 'up' | 'down') => {
    try {
      await onVote(issue.id, type);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setIsSubmittingComment(true);
    try {
      await onAddComment(issue.id, authorName, commentText.trim(), authorRole, commentPhoto);
      setCommentText('');
      setCommentPhoto(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handlePledgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCrowdfund) return;
    setIsPledging(true);
    try {
      await onCrowdfund(issue.id, pledgeAmount, backerName, backerEmail);
      alert(`💖 Thank you! Your community pledge of $${pledgeAmount} has been registered!`);
    } catch (err) {
      console.error(err);
      alert('Failed to register pledge.');
    } finally {
      setIsPledging(false);
    }
  };

  // Maps completion steps based on current status
  const getCompletedStepsCount = () => {
    if (!issue.resolutionPlan) return 0;
    const totalSteps = issue.resolutionPlan.steps.length;
    if (issue.status === 'Resolved') return totalSteps;
    if (issue.status === 'In Progress') return Math.ceil(totalSteps / 2);
    if (issue.status === 'Approved') return 1;
    return 0;
  };

  const getUrgencyClass = (urg: string) => {
    switch (urg) {
      case 'Critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'High': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'Medium': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-100';
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Resolved': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'In Progress': return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'Approved': return 'text-indigo-700 bg-indigo-50 border-indigo-200';
      case 'Validating': return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'Spam': return 'text-red-700 bg-red-50 border-red-200';
      default: return 'text-slate-700 bg-slate-50 border-slate-200';
    }
  };

  const getSLAInfo = () => {
    const createdTime = new Date(issue.createdAt).getTime();
    let durationHours = 168; // default 7 days for Low
    if (issue.urgency === 'Critical') durationHours = 24;
    else if (issue.urgency === 'High') durationHours = 72;
    else if (issue.urgency === 'Medium') durationHours = 120;

    const deadlineTime = createdTime + durationHours * 60 * 60 * 1000;
    const now = Date.now();

    if (issue.status === 'Resolved') {
      const resolvedTime = new Date(issue.updatedAt).getTime();
      const timeTakenMs = resolvedTime - createdTime;
      const daysTaken = (timeTakenMs / (24 * 60 * 60 * 1000)).toFixed(1);
      const isBreached = resolvedTime > deadlineTime;
      return {
        text: isBreached 
          ? `SLA Breach on Resolution (Took ${daysTaken} days, target was ${durationHours / 24} days)` 
          : `SLA Goal Met! Resolved in ${daysTaken} days (Goal: ${durationHours / 24} days)`,
        color: isBreached ? 'text-rose-600 bg-rose-50 border-rose-200' : 'text-emerald-700 bg-emerald-50 border-emerald-200',
        breached: isBreached
      };
    }

    const diffMs = deadlineTime - now;
    if (diffMs > 0) {
      const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
      const hours = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
      return {
        text: `🕒 ${days}d, ${hours}h remaining to resolve (SLA Target)`,
        color: 'text-amber-700 bg-amber-50 border-amber-200 font-semibold',
        breached: false
      };
    } else {
      const overdueMs = Math.abs(diffMs);
      const days = Math.floor(overdueMs / (24 * 60 * 60 * 1000));
      const hours = Math.floor((overdueMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
      return {
        text: `🚨 SLA BREACHED by ${days}d, ${hours}h - Escalated to Ward Supervisor`,
        color: 'text-red-700 bg-red-50 border-red-200 animate-pulse font-semibold',
        breached: true
      };
    }
  };

  const slaInfo = getSLAInfo();
  const completedSteps = getCompletedStepsCount();

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col"
        id={`details-modal-${issue.id}`}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono font-bold text-slate-400">REPORT #{issue.id}</span>
            <span className={`text-[11px] px-2.5 py-0.5 rounded-full border font-semibold ${getStatusClass(issue.status)}`}>
              {issue.status}
            </span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-150 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Split Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm">
          
          {/* Left Column: Issue Description & Comments */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between items-start gap-4">
                <h3 className="text-xl font-bold text-slate-900 tracking-tight">{issue.title}</h3>
                <span className={`text-xs px-2.5 py-0.5 rounded-full border shrink-0 ${getUrgencyClass(issue.urgency)}`}>
                  {issue.urgency} Urgency
                </span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-slate-400">
                <span>Category: <strong className="text-slate-600">{issue.category}</strong></span>
                <span>•</span>
                <span>Location: <strong className="text-slate-600">{issue.address}</strong></span>
              </div>

              {/* Ward and SLA banner */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs flex items-center justify-between">
                  <span className="text-slate-400 font-medium">Assigned Sector:</span>
                  <span className="font-bold text-slate-700">{issue.ward || 'Ward 15 - Central Core'}</span>
                </div>
                <div className={`border rounded-lg p-3 text-xs flex items-center justify-center ${slaInfo.color}`}>
                  <span className="text-center font-semibold">{slaInfo.text}</span>
                </div>
              </div>
            </div>

            {/* Before vs After Visual Evidence */}
            {(issue.imageUrl || issue.resolvedImageUrl) && (
              <div className="space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">Visual Evidence</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Before / Reported State */}
                  {issue.imageUrl && (
                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 shadow-xs relative">
                      <div className="h-44 w-full relative">
                        <img src={issue.imageUrl} alt="Before / Reported State" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <span className="absolute top-2.5 left-2.5 bg-red-600 text-white font-mono text-[9px] font-bold px-2 py-0.5 uppercase tracking-wider rounded">
                          BEFORE / REPORTED
                        </span>
                      </div>
                    </div>
                  )}

                  {/* After / Solved State */}
                  {issue.resolvedImageUrl ? (
                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 shadow-xs relative">
                      <div className="h-44 w-full relative">
                        <img src={issue.resolvedImageUrl} alt="After / Resolved State" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <span className="absolute top-2.5 left-2.5 bg-emerald-600 text-white font-mono text-[9px] font-bold px-2 py-0.5 uppercase tracking-wider rounded">
                          AFTER / RESOLVED
                        </span>
                      </div>
                    </div>
                  ) : (
                    issue.status === 'Resolved' && (
                      <div className="border border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center p-4 text-center h-44 bg-slate-50">
                        <span className="text-xs text-slate-400 italic">No resolution photo submitted.</span>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-700">Citizen Observation</h4>
              <p className="text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                {issue.description}
              </p>
            </div>

            {/* Upvote & Endorsement Box */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 flex items-center justify-between flex-wrap gap-4">
              <div className="space-y-0.5 min-w-[200px]">
                <span className="text-xs font-bold text-slate-700">Validation Endorsement</span>
                <p className="text-[11px] text-slate-400">Help authorities verify this issue by adding your civic vote. More upvotes trigger escalation alerts.</p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => handleVoteClick('up')}
                  className="flex items-center space-x-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg py-1.5 px-3.5 transition font-semibold text-xs"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{issue.upvotes} Upvotes</span>
                </button>
                <button
                  onClick={() => handleVoteClick('down')}
                  className="flex items-center space-x-1.5 bg-slate-150 hover:bg-slate-200 text-slate-600 border border-slate-250 rounded-lg py-1.5 px-3 transition text-xs"
                >
                  <ThumbsDown className="w-3.5 h-3.5 text-slate-400" />
                  <span>{issue.downvotes}</span>
                </button>
              </div>
            </div>

            {/* Crowdfunding micro-campaign */}
            {issue.crowdfund && (
              <div className="bg-amber-50/50 p-5 rounded-xl border border-amber-200 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800">Community Crowdfund Active</span>
                    <h5 className="font-bold text-slate-800 text-xs">Project: {issue.crowdfund.itemNeeded}</h5>
                  </div>
                  <span className="text-xs font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded shrink-0">
                    Goal: ${issue.crowdfund.targetAmount}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-slate-500 font-medium">
                    <span>Raised: <strong className="text-slate-850">${issue.crowdfund.raisedAmount}</strong></span>
                    <span>{Math.round((issue.crowdfund.raisedAmount / issue.crowdfund.targetAmount) * 100)}% Funded</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-amber-500 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, (issue.crowdfund.raisedAmount / issue.crowdfund.targetAmount) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>{issue.crowdfund.backerCount} neighbors contributed</span>
                    <span>${issue.crowdfund.targetAmount - issue.crowdfund.raisedAmount} remaining</span>
                  </div>
                </div>

                <form onSubmit={handlePledgeSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end pt-1">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[9px] font-bold text-slate-500 uppercase">Your Email</label>
                    <input 
                      type="email" 
                      required 
                      value={backerEmail}
                      onChange={(e) => setBackerEmail(e.target.value)}
                      placeholder="email@example.com" 
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white focus:outline-hidden focus:border-indigo-500" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold text-slate-500 uppercase">Pledge</label>
                    <select 
                      value={pledgeAmount}
                      onChange={(e) => setPledgeAmount(Number(e.target.value))}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white focus:outline-hidden focus:border-indigo-500"
                    >
                      <option value="10">$10</option>
                      <option value="25">$25</option>
                      <option value="50">$50</option>
                      <option value="100">$100</option>
                    </select>
                  </div>
                  <button 
                    type="submit" 
                    disabled={isPledging}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg transition text-center disabled:opacity-50"
                  >
                    {isPledging ? 'Pledging...' : 'Chip In'}
                  </button>
                </form>
              </div>
            )}

            {/* Comment Section */}
            <div className="space-y-4 pt-2">
              <h4 className="font-bold text-slate-700 flex items-center space-x-2">
                <MessageSquare className="w-4.5 h-4.5 text-slate-500" />
                <span>Discussion & Official Updates ({issue.comments.length})</span>
              </h4>

              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {issue.comments.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No comments submitted. Start the discussion below!</p>
                ) : (
                  issue.comments.map(comment => (
                    <div 
                      key={comment.id}
                      className={`p-3.5 rounded-xl border ${
                        comment.role === 'official' 
                          ? 'bg-emerald-50/50 border-emerald-100' 
                          : comment.role === 'system'
                          ? 'bg-indigo-50/50 border-indigo-100 text-indigo-800'
                          : 'bg-slate-50/40 border-slate-100'
                      }`}
                    >
                      <div className="flex justify-between items-center pb-1">
                        <span className="font-semibold text-slate-700 text-xs flex items-center space-x-1.5">
                          <UserCircle2 className={`w-4 h-4 ${comment.role === 'official' ? 'text-emerald-600' : 'text-slate-400'}`} />
                          <span>{comment.author}</span>
                          {comment.role === 'official' && (
                            <span className="text-[9px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-bold uppercase">OFFICIAL</span>
                          )}
                          {comment.role === 'system' && (
                            <span className="text-[9px] bg-indigo-600 text-white px-1.5 py-0.2 rounded font-bold uppercase">SYSTEM</span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed pl-5">{comment.text}</p>
                      
                      {/* Attached comment photo */}
                      {comment.imageUrl && (
                        <div className="mt-2.5 ml-5 rounded-lg overflow-hidden border border-slate-200 max-w-xs bg-slate-100">
                          <img src={comment.imageUrl} alt="Follow-up Visual Attachment" className="max-h-40 w-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleCommentSubmit} className="space-y-3 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Your Name"
                    className="border border-slate-200 rounded-lg p-2 text-xs focus:outline-hidden focus:border-indigo-500"
                  />
                  <select
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value as 'citizen' | 'official')}
                    className="border border-slate-200 rounded-lg p-2 text-xs bg-white focus:outline-hidden focus:border-indigo-500"
                  >
                    <option value="citizen">Citizen Representative</option>
                    <option value="official">Official Authority</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Attach Comment Photo (Optional):</span>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleCommentImageUpload} 
                      className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-slate-150 file:text-slate-700 hover:file:bg-slate-200"
                    />
                    {commentPhoto && (
                      <span className="text-[10px] text-emerald-600 font-bold">✓ Photo Attached</span>
                    )}
                  </div>
                </div>

                <div className="flex space-x-2">
                  <input
                    type="text"
                    required
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Submit observation or official resolution status update..."
                    className="flex-1 border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-hidden focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingComment}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white p-2.5 rounded-lg transition shrink-0 flex items-center justify-center disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column: AI Resolution Plan & Timeline */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Resolution Blueprint */}
            <div className="bg-indigo-950 text-indigo-100 p-5 rounded-2xl border border-indigo-900 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-indigo-800/60 pb-3">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-400" />
                  <span className="font-bold tracking-tight text-slate-100">AI Resolution Blueprint</span>
                </div>
                <span className="text-[9px] bg-indigo-800 px-2 py-0.5 rounded text-indigo-300 font-mono font-bold uppercase">
                  CONFIDENCE: {Math.round(issue.aiConfidence * 100)}%
                </span>
              </div>

              {issue.resolutionPlan ? (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-4 border-b border-indigo-900 pb-3 text-[11px]">
                    <div>
                      <span className="text-indigo-400 block font-semibold uppercase tracking-wider">Assigned Agency</span>
                      <span className="text-slate-100 font-medium">{issue.resolutionPlan.department}</span>
                    </div>
                    <div>
                      <span className="text-indigo-400 block font-semibold uppercase tracking-wider">Est. Cost Bracket</span>
                      <span className="text-slate-100 font-mono font-medium">{issue.resolutionPlan.estimatedCost}</span>
                    </div>
                  </div>

                  {/* Action steps */}
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-indigo-400 font-semibold uppercase tracking-wider">Operational Milestones</span>
                      <span className="text-indigo-300 font-mono">
                        {completedSteps}/{issue.resolutionPlan.steps.length} Steps
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      {issue.resolutionPlan.steps.map((step, idx) => {
                        const isDone = idx < completedSteps;
                        const isCurrent = idx === completedSteps && issue.status !== 'Resolved';
                        return (
                          <div 
                            key={idx} 
                            className={`flex items-start space-x-2.5 p-2 rounded-lg transition duration-200 ${
                              isDone ? 'bg-emerald-950/20 text-emerald-200' : isCurrent ? 'bg-indigo-900/40 text-slate-100 ring-1 ring-indigo-500/30' : 'text-slate-400'
                            }`}
                          >
                            <div className="pt-0.5 shrink-0">
                              {isDone ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : isCurrent ? (
                                <Play className="w-3 h-3 text-indigo-400 animate-pulse fill-indigo-400" />
                              ) : (
                                <div className="w-3 h-3 rounded-full border border-indigo-700 mt-0.5" />
                              )}
                            </div>
                            <span className="leading-tight text-[11px]">{step}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-indigo-900/40 p-3.5 rounded-xl border border-indigo-900/60 mt-1">
                    <span className="text-indigo-300 font-semibold block mb-0.5 text-[10px] uppercase tracking-wider">AI Co-Pilot Advisory</span>
                    <p className="text-[11px] leading-relaxed text-indigo-200/90">{issue.resolutionPlan.aiRecommendation}</p>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center text-indigo-300 text-xs">
                  Awaiting community votes or authority approval to compile Resolution Steps.
                </div>
              )}
            </div>

            {/* Official Resolution Desk Control Panel */}
            <div className="border-2 border-black p-5 rounded-none bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] dark:shadow-[3px_3px_0px_0px_rgba(255,255,255,1)] space-y-4">
              <div className="flex items-center space-x-2 border-b-2 border-slate-150 pb-2.5">
                <Wrench className="w-5 h-5 text-indigo-600 shrink-0" />
                <h4 className="font-black text-slate-800 uppercase tracking-tight text-xs">Official Resolution Desk</h4>
              </div>

              <form onSubmit={handleStatusUpdateSubmit} className="space-y-4 text-xs">
                {/* Status selector */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700 uppercase tracking-wide text-[10px]">Operational Status</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['In Progress', 'Resolved', 'Spam'].map((statusOption) => (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() => setNewStatus(statusOption)}
                        className={`py-2 px-1 border-2 border-black text-center font-black transition ${
                          newStatus === statusOption 
                            ? 'bg-yellow-300 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' 
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {statusOption === 'Resolved' ? 'Resolved ✓' : statusOption}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Status action note */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700 uppercase tracking-wide text-[10px]">Action & Status Update Note</label>
                  <textarea
                    required
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    rows={3}
                    placeholder={
                      newStatus === 'Resolved' 
                        ? "Describe the resolution actions performed (e.g. repaved pothole, fixed bulb, cleared mattresses)..."
                        : "Describe the status dispatch actions performed..."
                    }
                    className="w-full border-2 border-black p-2.5 focus:outline-hidden bg-slate-50 font-mono text-xs text-slate-800"
                  />
                </div>

                {/* Image upload (only if Resolved) */}
                {newStatus === 'Resolved' && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <label className="block font-bold text-slate-700 uppercase tracking-wide text-[10px]">Upload Resolution Photo (Evidence)</label>
                    
                    <div className="flex flex-col gap-2">
                      <div className="h-28 border-2 border-dashed border-slate-300 hover:border-black rounded-lg flex flex-col items-center justify-center p-2 text-center relative overflow-hidden bg-slate-50/50 cursor-pointer">
                        {resolvedPhoto ? (
                          <div className="absolute inset-0 w-full h-full">
                            <img src={resolvedPhoto} alt="Resolution Evidence" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <button
                              type="button"
                              onClick={() => setResolvedPhoto(null)}
                              className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 text-[8px] hover:bg-black font-bold"
                            >
                              ✕ Clear
                            </button>
                          </div>
                        ) : (
                          <>
                            <Upload className="w-5 h-5 text-slate-400 mb-1" />
                            <span className="text-[10px] text-slate-500 font-medium">Click / Drag to upload photo</span>
                            <input type="file" accept="image/*" onChange={handleResolvedImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                          </>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        <div className="h-px bg-slate-200 flex-1" />
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">OR</span>
                        <div className="h-px bg-slate-200 flex-1" />
                      </div>

                      <button
                        type="button"
                        onClick={handleSelectSimulatedResolvedPhoto}
                        className="w-full py-2 px-3 border border-indigo-600 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold tracking-tight rounded-md transition text-[10px] flex items-center justify-center space-x-1"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Apply AI-Simulated Resolved Photo</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className="w-full py-2.5 border-2 border-black bg-black text-white hover:bg-zinc-800 font-black uppercase tracking-wider transition text-xs flex items-center justify-center space-x-1.5 shadow-[2px_2px_0px_0px_rgba(100,100,100,1)] disabled:opacity-50"
                >
                  {isUpdatingStatus ? (
                    <span>Publishing Status...</span>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      <span>Publish Status & Solve</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Official Activity Log / Timeline */}
            <div className="border border-slate-100 p-5 rounded-xl space-y-4 bg-slate-50/20">
              <h4 className="font-bold text-slate-700 flex items-center space-x-2">
                <Clock className="w-4.5 h-4.5 text-slate-500" />
                <span>Accountability Audit Log</span>
              </h4>

              <div className="relative border-l border-slate-200 ml-2.5 pl-5 space-y-4 pt-1 pb-1">
                {issue.timeline.map(evt => (
                  <div key={evt.id} className="relative text-xs">
                    {/* Circle icon on the line */}
                    <div className="absolute -left-[27px] top-0.5 bg-white border-2 border-slate-200 p-0.5 rounded-full">
                      <div className={`w-1.5 h-1.5 rounded-full ${
                        evt.status === 'Resolved' ? 'bg-emerald-500' : evt.status === 'In Progress' ? 'bg-blue-500' : 'bg-slate-400'
                      }`} />
                    </div>
                    
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-700">{evt.status}</span>
                        <span className="text-[9px] text-slate-400 font-mono">{new Date(evt.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-500 text-[11px] leading-relaxed">{evt.description}</p>
                      <span className="text-[9px] text-slate-400">By: <strong className="text-slate-500 font-normal">{evt.updatedBy}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </motion.div>
    </div>
  );
}
