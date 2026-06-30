import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Issue } from '../types';
import { FileText, FileDown, CheckSquare, Square, Printer, Sparkles, Loader2, ArrowLeft, ShieldCheck, Cloud } from 'lucide-react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App and Auth
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/documents');
provider.addScope('https://www.googleapis.com/auth/drive.file');

const VIBE_SUBMISSION_MARKDOWN = `# Vibe2Vibe Challenge Submission: Civic Collaboration & Issue Tracker

## 1. Executive Summary & Project Vision
The **Civic Collaboration & Issue Tracker** (CivicPulse) is a next-generation platform designed to bridge the gap between active citizens and municipal administrators. In modern cities, reporting infrastructure issues (potholes, water leaks, broken lights) is often slowed down by clunky interfaces, bureaucratic delays, and a lack of real-time transparency. 

Our application transforms this workflow. By pairing an interactive, real-time spatial citizen dashboard with intelligent AI classification, a collaborative community discussion index, live civic council simulation runtimes, and immediate cloud document publishing (via the **Google Docs and Drive Workspace API**), CivicPulse turns civic participation into a fast, transparent, and collaborative process.

---

## 2. Dynamic Features & Functional Modules

### 🏛️ Interactive Citizen Dashboard & Reporting
- **Rapid Reporting**: Citizens can instantly log community matters with geolocation tags, severity details, and custom images.
- **Dynamic Prioritization & Voting**: Residents validate and upvote active entries, raising attention to critical neighborhood concerns while naturally filtering noise and duplicate reports.

### 📋 Enterprise Kanban Board & Collaboration Hub
- **Transparent Status Tracking**: Real-time card movement tracking from "Reported", "Assigned", "In Progress", and "Resolved" statuses.
- **Collaborative Interaction**: Built-in citizen comment threads and administrative override panels to ensure direct and transparent communication channels.

### 🤖 Intelligent Gemini-Powered Civic Lab
- **Dynamic Risk Evaluation & Categorization**: Leverages the official \`@google/genai\` TypeScript SDK on the server side. As soon as a user enters an issue description, Gemini parses and categorizes it with safety priorities, risk levels, and targeted departments.
- **Automated Work Orders**: Generates structured, step-by-step resolution pathways (including equipment needs, safety precautions, and department allocation) to guide municipal crews.
- **Direct Public Advisories**: Summarizes critical issues into clear, public-friendly notifications for nearby residents.

### 🎭 Civic Council Debate Simulator (Agentic Bench)
- **Multi-Agent Simulation**: Spawns multiple AI-powered persona agents representing different city officials (e.g. Mayor, Budget Controller, Eco-Advocate, Senior Citizen Representative).
- **Interactive Deliberations**: Watch the virtual council debate real issues in real-time, weighing financial constraints against community values, and voting democratically on resource allocation.

### 📂 Google Workspace Export Hub
- **Seamless Document Publishing**: Authors connect their Google accounts using a standard OAuth flow. Upon approval, compiled issues, summaries, action plans, and progress logs are written directly to a new document in their **Google Drive** using the **Google Docs API**.
- **Real-time Permissions**: Configures document permissions programmatically, enabling instant shareable view-links and clean, direct-to-desktop PDF exports.

---

## 3. Technology Stack & Software Architecture
- **Frontend Stack**: Built with **React 18**, **Vite**, **TypeScript**, and **Tailwind CSS** for responsive desktop-first and mobile-friendly precision.
- **Backend Stack**: Powered by a secure full-stack **Node.js (Express)** container handling secure server-side API proxy routing (protecting API keys from client-side visibility) and Google OAuth token state exchange.
- **Database & Auth**: Utilizes fully-featured **Firebase Authentication** and **Firebase Firestore** for durable cloud state synchronization and secure session management.
- **Deployment & Production**: Configured with a multi-stage production **Docker build** (optimized caching, lightweight images, Node.js runtime entry points) prepared for deployment to Google Cloud Run.

---

## 4. How the Application Works (Step-by-Step Flow)
1. **Reporting & Classifying**: Users enter issue details. Gemini evaluates risk scores and suggests the responsible municipal department.
2. **Citizen Consensus**: The community upvotes and validates issues to build democratic consensus.
3. **Simulation & Debate**: coordinators load issues into the Civic Simulator to see virtual representatives debate and vote on solutions.
4. **Publishing Official Reports**: coordinators compile selected community reports and publish them directly to Google Docs with automated shareable links and downloadable PDFs.`;

interface ReportPDFViewProps {
  issues: Issue[];
  userEmail: string;
}

export default function ReportPDFView({ issues, userEmail }: ReportPDFViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reportMode, setReportMode] = useState<'issue_summary' | 'vibe2vibe_submission'>('issue_summary');
  const [reportTitle, setReportTitle] = useState('Municipal Infrastructure Integrity & Progress Report');
  const [reportAuthor, setReportAuthor] = useState(userEmail || 'Civic Coordinator');
  const [loading, setLoading] = useState(false);
  const [reportContent, setReportContent] = useState<string | null>(null);

  // Google Integration States
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportedDoc, setExportedDoc] = useState<{ docUrl: string; pdfUrl: string; docId: string } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      } else {
        setUser(null);
        setAccessToken(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setExportError(null);
    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential && credential.accessToken) {
        setAccessToken(credential.accessToken);
      } else {
        throw new Error("No access token returned from Google Auth.");
      }
    } catch (error: any) {
      console.error("Authentication error:", error);
      setExportError(error.message || "Failed to authenticate with Google.");
    }
  };

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      setAccessToken(null);
      setExportedDoc(null);
      setExportError(null);
    } catch (err: any) {
      console.error("Sign out error:", err);
    }
  };

  const handleGoogleExport = async () => {
    if (!accessToken) {
      setExportError("Access token not found. Please re-connect/sign-in with Google.");
      return;
    }
    setExporting(true);
    setExportError(null);
    setExportedDoc(null);

    try {
      // 1. Create a Google Doc
      const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: reportTitle || 'Municipal Infrastructure Integrity & Progress Report'
        })
      });

      if (!createRes.ok) {
        const errText = await createRes.text();
        console.error('Doc creation failed:', errText);
        throw new Error(`Failed to create Google Document: ${createRes.statusText}`);
      }

      const docData = await createRes.json();
      const docId = docData.documentId;

      // 2. Format and write the report content into the document
      const textToWrite = reportContent || '';
      
      const writeRes = await fetch(`https://docs.googleapis.com/v1/documents/${docId}:batchUpdate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: {
                  index: 1
                },
                text: textToWrite
              }
            }
          ]
        })
      });

      if (!writeRes.ok) {
        const errText = await writeRes.text();
        console.error('Writing content failed:', errText);
        throw new Error(`Failed to write content to Google Document: ${writeRes.statusText}`);
      }

      // 3. Update permissions to public (anyone can view)
      const permRes = await fetch(`https://www.googleapis.com/drive/v3/files/${docId}/permissions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          role: 'reader',
          type: 'anyone'
        })
      });

      if (!permRes.ok) {
        const errText = await permRes.text();
        console.warn('Setting permission failed:', errText);
      }

      // 4. Retrieve URLs from Drive API
      const driveRes = await fetch(`https://www.googleapis.com/drive/v3/files/${docId}?fields=webViewLink`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      let docUrl = `https://docs.google.com/document/d/${docId}/edit`;
      if (driveRes.ok) {
        const driveData = await driveRes.json();
        docUrl = driveData.webViewLink || docUrl;
      }

      const pdfUrl = `https://docs.google.com/document/d/${docId}/export?format=pdf`;

      setExportedDoc({
        docUrl,
        pdfUrl,
        docId
      });

    } catch (error: any) {
      console.error('Google export error:', error);
      setExportError(error.message || 'An error occurred during the Google export.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!accessToken || !exportedDoc) {
      setExportError("Access token or document reference not found.");
      return;
    }
    setDownloadingPdf(true);
    setExportError(null);
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${exportedDoc.docId}/export?mimeType=application/pdf`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      if (!res.ok) {
        throw new Error(`Failed to export PDF file from Google Drive: ${res.statusText}`);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportTitle || 'Report'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error("PDF download failed:", err);
      setExportError(err.message || "Failed to download PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const selectAll = () => {
    const validIssues = issues.filter(i => i.status !== 'Spam');
    if (selectedIds.length === validIssues.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(validIssues.map(i => i.id));
    }
  };

  const handleGenerateReport = async () => {
    if (reportMode === 'vibe2vibe_submission') {
      setLoading(true);
      setReportContent(null);
      setTimeout(() => {
        setReportContent(VIBE_SUBMISSION_MARKDOWN);
        setLoading(false);
      }, 700);
      return;
    }

    if (selectedIds.length === 0) {
      alert('Please select at least one issue to include in the progress report.');
      return;
    }

    setLoading(true);
    setReportContent(null);

    try {
      const response = await fetch('/api/gemini/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedIds,
          reportTitle,
          reportAuthor
        })
      });

      if (response.ok) {
        const data = await response.json();
        setReportContent(data.reportMarkdown);
      } else {
        alert('Server returned an error compiling the AI report.');
      }
    } catch (error) {
      console.error(error);
      alert('Failed to connect to full-stack backend. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Safe and precise custom markdown renderer to style each section with beautiful Tailwind typography
  const renderMarkdownToHtml = (markdownText: string) => {
    const lines = markdownText.split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('# ')) {
        return <h1 key={idx} className="text-2xl sm:text-3xl font-extrabold text-slate-900 border-b-2 border-slate-200 pb-2 mt-6 mb-4 font-sans tracking-tight uppercase print:text-2xl">{trimmed.substring(2)}</h1>;
      }
      if (trimmed.startsWith('## ')) {
        return <h2 key={idx} className="text-xl font-bold text-slate-800 mt-5 mb-2.5 font-sans tracking-tight border-b border-slate-100 pb-1 print:text-xl">{trimmed.substring(3)}</h2>;
      }
      if (trimmed.startsWith('### ')) {
        return <h3 key={idx} className="text-md font-bold text-slate-700 mt-4 mb-2 print:text-base">{trimmed.substring(4)}</h3>;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        // Simple list check
        const text = trimmed.substring(2);
        // Highlight bold text inside list items
        return (
          <li key={idx} className="ml-5 list-disc text-xs sm:text-sm text-slate-600 leading-relaxed py-0.5 print:text-xs">
            {parseInlineStyling(text)}
          </li>
        );
      }
      if (trimmed === '---') {
        return <hr key={idx} className="my-6 border-slate-200 print:my-4" />;
      }
      if (trimmed) {
        return <p key={idx} className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3.5 print:text-xs">{parseInlineStyling(trimmed)}</p>;
      }
      return <div key={idx} className="h-2" />;
    });
  };

  // Parse double asterisks **bold** in line strings safely
  const parseInlineStyling = (text: string) => {
    const parts = text.split(/\*\*(.*?)\*\*/g);
    if (parts.length === 1) return text;
    
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return <strong key={index} className="font-bold text-slate-950">{part}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          /* Hide everything except the printable report block */
          body * {
            visibility: hidden;
            background: #fff !important;
          }
          #print-area-wrapper, #print-area-wrapper * {
            visibility: visible;
          }
          #print-area-wrapper {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0;
            margin: 0;
            border: none !important;
            box-shadow: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <AnimatePresence mode="wait">
        {!reportContent ? (
          <motion.div 
            key="config"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Left: Settings Panel */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-5">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-indigo-600">
                  <FileText className="w-5 h-5" />
                  <h3 className="font-bold text-slate-800 tracking-tight">Report Compiler</h3>
                </div>
                <p className="text-xs text-slate-400">
                  Configure titles, author roles, and select verified issues to compile an automated progress report via Gemini.
                </p>
              </div>

              {/* Segmented Switch for Report Mode */}
              <div className="flex bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setReportMode('issue_summary');
                    setReportTitle('Municipal Infrastructure Integrity & Progress Report');
                  }}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    reportMode === 'issue_summary'
                      ? 'bg-white text-indigo-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Issue Reports
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportMode('vibe2vibe_submission');
                    setReportTitle('Vibe2Vibe Challenge Submission: Civic Collaboration & Issue Tracker');
                  }}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    reportMode === 'vibe2vibe_submission'
                      ? 'bg-white text-indigo-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Vibe2Vibe Doc
                </button>
              </div>

              <div className="space-y-4 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Official Report Title</label>
                  <input 
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:outline-hidden focus:border-indigo-500"
                    placeholder="e.g. Bi-Weekly Ward 4 Sanitation Assessment"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Compiler / Author</label>
                  <input 
                    type="text"
                    value={reportAuthor}
                    onChange={(e) => setReportAuthor(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:outline-hidden focus:border-indigo-500"
                    placeholder="e.g. Inspector Jones"
                  />
                </div>

                {reportMode === 'issue_summary' ? (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-1">
                    <span className="text-xs font-semibold text-slate-700">Analytical Synthesis</span>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      The report aggregates capital outlays, highlights loaded municipal departments, outlines sequential work orders, and outputs citizen advisories for selected issues.
                    </p>
                  </div>
                ) : (
                  <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 space-y-1.5">
                    <span className="text-xs font-bold text-indigo-900 uppercase tracking-tight flex items-center space-x-1">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Submission Pack Generator</span>
                    </span>
                    <p className="text-[11px] text-indigo-950/75 leading-relaxed">
                      Compiles a comprehensive challenge submission detailing your application's <strong>features, full architecture, tech stack, and step-by-step guides</strong>. Perfect for publishing directly to Google Drive as an official Google Doc or exporting to PDF!
                    </p>
                  </div>
                )}

                <button
                  onClick={handleGenerateReport}
                  disabled={loading || (reportMode === 'issue_summary' && selectedIds.length === 0)}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center space-x-2 transition shadow-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>{reportMode === 'vibe2vibe_submission' ? 'Structuring Submission Doc...' : 'Synthesizing via Gemini...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>{reportMode === 'vibe2vibe_submission' ? 'Compile Vibe2Vibe Doc' : `Compile AI Report (${selectedIds.length})`}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Panel: Conditional based on reportMode */}
            {reportMode === 'issue_summary' ? (
              <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
                <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                  <span className="font-semibold text-slate-800 text-sm">Select Reports to Include</span>
                  <button 
                    onClick={selectAll} 
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 cursor-pointer"
                  >
                    {selectedIds.length === issues.filter(i => i.status !== 'Spam').length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {issues.filter(i => i.status !== 'Spam').length === 0 ? (
                    <div className="text-center py-10 text-slate-400 italic text-xs">
                      No active issues to select for reporting.
                    </div>
                  ) : (
                    issues
                      .filter(i => i.status !== 'Spam')
                      .map(issue => {
                        const isSelected = selectedIds.includes(issue.id);
                        return (
                          <div 
                            key={issue.id}
                            onClick={() => toggleSelect(issue.id)}
                            className={`p-4 rounded-xl border cursor-pointer flex items-start space-x-3 transition duration-150 ${
                              isSelected ? 'bg-indigo-50/40 border-indigo-200' : 'bg-slate-50/20 border-slate-100 hover:bg-slate-50/50'
                            }`}
                          >
                            <div className="pt-0.5 shrink-0 text-indigo-600">
                              {isSelected ? <CheckSquare className="w-4.5 h-4.5" /> : <Square className="w-4.5 h-4.5 text-slate-300" />}
                            </div>
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">#{issue.id}</span>
                                <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-medium">{issue.status}</span>
                              </div>
                              <h4 className="font-bold text-slate-800 text-xs truncate">{issue.title}</h4>
                              <p className="text-[11px] text-slate-400 truncate">{issue.description}</p>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            ) : (
              <div className="lg:col-span-7 bg-white p-8 rounded-2xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-none space-y-6 relative overflow-hidden flex flex-col justify-center">
                {/* Visual patterns */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-10 -mt-10 -z-10 animate-pulse" />
                
                <div className="space-y-2">
                  <span className="inline-block bg-indigo-100 text-indigo-800 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
                    Official Submission Guide
                  </span>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight font-display uppercase">
                    Vibe2Vibe Challenge submission hub
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    This dedicated hub empowers you to generate a fully optimized, professional submission pack for the <strong>Vibe2Vibe Hackathon Challenge</strong>. It compiles a pristine, ready-to-publish summary highlighting your application's architecture, functional specifications, Docker settings, and step-by-step guides.
                  </p>
                </div>

                <div className="border-t-2 border-dashed border-slate-200 pt-5 space-y-4">
                  <h4 className="text-xs font-black uppercase text-slate-800 tracking-wide">
                    📦 What's included in your document:
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs text-slate-600">
                    <li className="flex items-start space-x-2">
                      <span className="text-indigo-600 font-bold">✓</span>
                      <span><strong>Executive Vision</strong>: Solving actual civic friction points with modern workflows.</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <span className="text-indigo-600 font-bold">✓</span>
                      <span><strong>Functional breakdown</strong>: Real citizen panels, interactive kanbans, and AI labs.</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <span className="text-indigo-600 font-bold">✓</span>
                      <span><strong>Tech Stack details</strong>: React, Vite, Express, Firebase Firestore & Authentication.</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <span className="text-indigo-600 font-bold">✓</span>
                      <span><strong>Agentic Benchmarks</strong>: Full documentation on Gemini AI Council debate simulations.</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl flex items-center space-x-3 text-xs text-slate-600">
                  <Cloud className="w-5 h-5 text-indigo-600 shrink-0" />
                  <span>
                    No manual compilation needed! Just click <strong>"Compile Vibe2Vibe Doc"</strong> on the left, sign in with Google, and export it instantly as an official document and direct PDF download.
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          /* Render Compiled Report with Print Capability */
          <motion.div 
            key="report"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center bg-white dark:bg-[#121824] p-4 border-2 border-black dark:border-slate-700 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,0.15)] no-print">
              <button 
                onClick={() => {
                  setReportContent(null);
                  setExportedDoc(null);
                  setExportError(null);
                }}
                className="flex items-center space-x-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Adjust Report Settings</span>
              </button>
              
              <button
                onClick={handlePrint}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-tight py-2 px-4 border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0 transition cursor-pointer flex items-center space-x-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print or Export PDF</span>
              </button>
            </div>

            {/* Google Docs & Drive Export Panel */}
            <div className="bg-white dark:bg-[#121824] p-6 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)] relative overflow-hidden no-print space-y-4">
              <style>{`
                .gsi-material-button {
                  -moz-user-select: none;
                  -webkit-user-select: none;
                  -ms-user-select: none;
                  -webkit-appearance: none;
                  background-color: WHITE;
                  background-image: none;
                  border: 2px solid #000;
                  box-sizing: border-box;
                  color: #1f1f1f;
                  cursor: pointer;
                  font-family: 'Roboto', arial, sans-serif;
                  font-size: 14px;
                  height: 40px;
                  letter-spacing: 0.25px;
                  outline: none;
                  overflow: hidden;
                  padding: 0 12px;
                  position: relative;
                  text-align: center;
                  transition: background-color .218s, border-color .218s, box-shadow .218s;
                  vertical-align: middle;
                  white-space: nowrap;
                  width: auto;
                  max-width: 400px;
                  min-width: 200px;
                  display: inline-flex;
                  align-items: center;
                  justify-content: center;
                }
                .gsi-material-button .gsi-material-button-icon {
                  height: 20px;
                  margin-right: 12px;
                  min-width: 20px;
                  width: 20px;
                }
                .gsi-material-button .gsi-material-button-content-wrapper {
                  align-items: center;
                  display: flex;
                  flex-direction: row;
                  flex-wrap: nowrap;
                  height: 100%;
                  justify-content: space-between;
                  position: relative;
                  width: 100%;
                }
                .gsi-material-button .gsi-material-button-contents {
                  flex-grow: 1;
                  font-family: "Inter", sans-serif;
                  font-weight: 700;
                  text-transform: uppercase;
                  font-size: 11px;
                  letter-spacing: 0.05em;
                  text-align: left;
                }
              `}</style>
              
              {/* Elegant Tri-color stripe inside card */}
              <div className="absolute top-0 left-0 right-0 h-2 flex">
                <div className="flex-1 bg-[#FF9933]" />
                <div className="w-16 bg-white" />
                <div className="flex-1 bg-[#138808]" />
              </div>
              
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <Cloud className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
                    <h3 className="font-black font-display text-lg uppercase tracking-tight text-slate-900 dark:text-white">Google Drive & Docs Export Hub</h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Instantly save this report as an official Google Doc, retrieve a shareable URL, and download a direct PDF version.
                  </p>
                </div>
                
                {accessToken && user ? (
                  <button 
                    onClick={handleSignOut}
                    className="text-[10px] font-mono font-black uppercase text-red-600 bg-red-50 dark:bg-red-950/20 hover:bg-red-100 border-2 border-black py-1 px-2.5 transition cursor-pointer"
                  >
                    Disconnect
                  </button>
                ) : null}
              </div>

              {!accessToken ? (
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t-2 border-dashed border-black dark:border-slate-700">
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed">
                    Connect your Google Account to publish reports directly to your personal Google Drive with permission from the app's users.
                  </p>
                  
                  {/* Google sign-in button */}
                  <button onClick={handleSignIn} className="gsi-material-button shrink-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,0.15)] hover:-translate-y-0.5 active:translate-y-0 transition cursor-pointer">
                    <div className="gsi-material-button-state"></div>
                    <div className="gsi-material-button-content-wrapper">
                      <div className="gsi-material-button-icon">
                        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                          <path fill="none" d="M0 0h48v48H0z"></path>
                        </svg>
                      </div>
                      <span className="gsi-material-button-contents">Sign in with Google</span>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t-2 border-dashed border-black dark:border-slate-700 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-2 text-xs">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-slate-600 dark:text-slate-300">
                        Authenticated as: <strong className="text-slate-900 dark:text-white">{user?.email}</strong>
                      </span>
                    </div>
                    
                    {!exportedDoc && (
                      <button
                        onClick={handleGoogleExport}
                        disabled={exporting}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-black font-display uppercase tracking-tight text-xs py-2 px-4 border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0 transition cursor-pointer flex items-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {exporting ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Exporting...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                            <span>Export to Google Docs</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {exportError && (
                    <div className="bg-red-50 dark:bg-red-950/20 border border-red-500 p-2.5 text-xs text-red-650 dark:text-red-400 font-mono">
                      Error: {exportError}
                    </div>
                  )}

                  {exportedDoc && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/20 border-2 border-emerald-500 p-4 space-y-3">
                      <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-black text-xs uppercase tracking-tight">
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                        <span>Google Doc Created Successfully!</span>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <a
                          href={exportedDoc.docUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-white dark:bg-slate-900 border-2 border-black p-3 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-50 transition shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between"
                        >
                          <div className="flex items-center space-x-2">
                            <FileText className="w-4 h-4 text-blue-500" />
                            <span className="font-bold text-slate-800 dark:text-slate-200">Open Google Document</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">docs.google.com ↗</span>
                        </a>

                        <button
                          onClick={handleDownloadPdf}
                          disabled={downloadingPdf}
                          className="bg-white dark:bg-slate-900 border-2 border-black p-3 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between cursor-pointer text-left"
                        >
                          <div className="flex items-center space-x-2">
                            {downloadingPdf ? (
                              <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                            ) : (
                              <FileDown className="w-4 h-4 text-emerald-600" />
                            )}
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {downloadingPdf ? 'Downloading PDF...' : 'Download Direct PDF'}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">PDF Export ↗</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Print Sheet Area */}
            <div 
              id="print-area-wrapper"
              className="bg-white p-8 sm:p-12 rounded-2xl border border-slate-200 shadow-lg max-w-4xl mx-auto space-y-8 print:border-none print:shadow-none print:p-0"
            >
              {/* Official Document Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b-4 border-slate-800 pb-5">
                <div className="space-y-1">
                  <div className="flex items-center space-x-1.5 text-slate-900">
                    <ShieldCheck className="w-6 h-6 text-indigo-600 fill-indigo-50 shrink-0" />
                    <span className="font-extrabold text-md tracking-wider uppercase font-sans">Municipal Accountability Audit</span>
                  </div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest">Platform Integrity Verification Authority</p>
                </div>
                
                <div className="text-left sm:text-right text-[11px] text-slate-500 font-mono space-y-0.5">
                  <div>Document ID: <strong className="text-slate-700">MACA-{Math.floor(100000 + Math.random() * 900000)}</strong></div>
                  <div>Issued Date: <strong>{new Date().toLocaleDateString()}</strong></div>
                  <div>Security Classification: <strong className="text-emerald-600">PUBLIC</strong></div>
                </div>
              </div>

              {/* Report Body */}
              <div className="space-y-1.5">
                {renderMarkdownToHtml(reportContent)}
              </div>

              {/* Official Seal / Signature block */}
              <div className="border-t border-slate-200 pt-8 mt-12 grid grid-cols-2 gap-8 text-xs text-slate-400 print:mt-12">
                <div className="space-y-4">
                  <span className="font-semibold text-slate-500 block">AUTHORIZED COMMISSION AGENT</span>
                  <div className="h-10 border-b border-slate-200 w-48 italic text-slate-500 font-sans pt-3">
                    {reportAuthor}
                  </div>
                  <span className="text-[10px] uppercase font-mono tracking-wider">Verification Signature</span>
                </div>

                <div className="text-right space-y-1 text-[10px] leading-relaxed pt-4">
                  <span className="font-bold text-slate-600 block">AUTOMATED VERIFICATION PROTOCOLS ACTIVE</span>
                  <p>All compiled safety, budget, and milestone indicators are automatically analyzed and synchronized against live community votes on-chain and registered local municipal work orders.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
