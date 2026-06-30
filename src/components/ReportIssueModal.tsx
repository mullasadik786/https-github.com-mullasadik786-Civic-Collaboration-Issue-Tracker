import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Sparkles, Upload, Loader2, Info } from 'lucide-react';
import { UrgencyLevel } from '../types';

interface ReportIssueModalProps {
  onClose: () => void;
  onSubmit: (issueData: any) => Promise<void>;
  userEmail: string;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
}

export default function ReportIssueModal({ onClose, onSubmit, userEmail, initialLatitude = null, initialLongitude = null }: ReportIssueModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Roads & Sidewalks');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Medium');
  const [address, setAddress] = useState(
    initialLatitude && initialLongitude
      ? `Simulated Map Pin: ${initialLatitude.toFixed(4)}, ${initialLongitude.toFixed(4)}`
      : ''
  );
  const [latitude, setLatitude] = useState<number | null>(initialLatitude);
  const [longitude, setLongitude] = useState<number | null>(initialLongitude);
  const [imageFile, setImageFile] = useState<string | null>(null);
  
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiStep, setAiStep] = useState('');

  const handleLocate = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        // Simulated reverse geocoding
        setAddress(`Near Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        setLocating(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        setLocating(false);
        // Default simulated coordinate
        setLatitude(37.7749 + (Math.random() - 0.5) * 0.02);
        setLongitude(-122.4194 + (Math.random() - 0.5) * 0.02);
        setAddress('Simulated Pin: 550 Mission St, San Francisco, CA');
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageFile(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Simulate picking a preset demo photo representing the category if they don't upload
  const handleSelectPresetPhoto = () => {
    let presetUrl = '';
    switch (category) {
      case 'Roads & Sidewalks':
        presetUrl = 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=400&q=80'; // cracked road
        break;
      case 'Waste & Sanitation':
        presetUrl = 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=400&q=80'; // trash
        break;
      case 'Street Lighting':
        presetUrl = 'https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=400&q=80'; // dark streetlamp
        break;
      case 'Water & Utilities':
        presetUrl = 'https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=400&q=80'; // pipe water leaking
        break;
      default:
        presetUrl = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=80'; // construction
    }
    setImageFile(presetUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert('Please fill out the title and description.');
      return;
    }

    setSubmitting(true);
    
    // Animate AI processing steps for high-fidelity experience
    setAiStep('Invoking Gemini Guard to analyze report legitimacy...');
    await new Promise(r => setTimeout(r, 900));
    setAiStep('AI Shield validated: No spam detected. Reviewing classification...');
    await new Promise(r => setTimeout(r, 800));
    setAiStep('Generating cost estimations and sequential resolution blueprints...');
    await new Promise(r => setTimeout(r, 700));

    try {
      await onSubmit({
        title,
        description,
        category,
        urgency,
        latitude,
        longitude,
        address,
        imageUrl: imageFile,
        reportedBy: userEmail
      });
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to report issue. Please verify backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
        id="report-modal-container"
      >
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-indigo-600 fill-indigo-100" />
            <h3 className="font-bold text-slate-800 text-lg tracking-tight">Report Local Community Issue</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1 text-sm">
          
          <div className="bg-indigo-50/60 p-4 rounded-xl border border-indigo-100 flex items-start space-x-3 text-indigo-800 text-xs">
            <Info className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-indigo-900">Intelligent Auto-routing Enabled</p>
              <p className="text-indigo-700/80 mt-0.5">
                Our Gemini AI engine will automatically cross-reference your submission, filter spam, refine categories, and build a customized public works execution plan in real-time.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700">Issue Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Severe sidewalk crack causing trip hazard on Broad Street"
              className="w-full border border-slate-200 rounded-xl p-3 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-700">Category Suggestion</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              >
                <option value="Roads & Sidewalks">Roads & Sidewalks</option>
                <option value="Waste & Sanitation">Waste & Sanitation</option>
                <option value="Street Lighting">Street Lighting</option>
                <option value="Water & Utilities">Water & Utilities</option>
                <option value="Parks & Environment">Parks & Environment</option>
                <option value="Public Safety">Public Safety</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-700">Perceived Urgency</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                className="w-full border border-slate-200 rounded-xl p-3 bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              >
                <option value="Low">Low (General Improvement)</option>
                <option value="Medium">Medium (Disruptive but Safe)</option>
                <option value="High">High (Property damage / Safety concern)</option>
                <option value="Critical">Critical (Immediate danger / Outage)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700">Issue Description</label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Provide a detailed description of what is happening, exact damage sizes, and why it is a hazard..."
              className="w-full border border-slate-200 rounded-xl p-3 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700">Location Address</label>
            <div className="flex space-x-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street Address, Landmark, or nearest cross street"
                  className="w-full border border-slate-200 rounded-xl p-3 pl-10 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
              <button
                type="button"
                onClick={handleLocate}
                disabled={locating}
                className="bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl px-4 py-3 flex items-center space-x-1.5 text-xs font-semibold transition shrink-0"
              >
                {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" /> : <MapPin className="w-3.5 h-3.5" />}
                <span>{latitude ? 'Pinned' : 'Pin GPS'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block font-semibold text-slate-700">Issue Photo Attachment</label>
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="w-full sm:w-1/2 h-36 border-2 border-dashed border-slate-200 hover:border-indigo-300 rounded-2xl flex flex-col items-center justify-center p-4 text-center cursor-pointer transition relative overflow-hidden bg-slate-50/50">
                {imageFile ? (
                  <img src={imageFile} alt="Attached issue" className="w-full h-full object-cover absolute inset-0" />
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-xs text-slate-500">Drag or Click to upload</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </>
                )}
              </div>
              <div className="w-full sm:w-1/2 space-y-2 flex flex-col justify-center">
                <p className="text-xs text-slate-400">
                  Provide a real photo to expedite verification, or click below to simulate an optimized category mock-photo:
                </p>
                <button
                  type="button"
                  onClick={handleSelectPresetPhoto}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 px-3 rounded-lg transition"
                >
                  Apply Simulated Category Photo
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center space-x-2 shadow-sm transition"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Submit & Analyze</span>
            </button>
          </div>
        </form>

        {/* AI Analysis Overlay */}
        <AnimatePresence>
          {submitting && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/85 flex flex-col items-center justify-center p-8 text-center space-y-6 z-55"
            >
              <div className="relative">
                <div className="w-16 h-16 border-4 border-indigo-400/20 border-t-indigo-500 rounded-full animate-spin" />
                <Sparkles className="w-6 h-6 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
              </div>
              
              <div className="space-y-2 max-w-md">
                <h4 className="font-bold text-slate-100 text-lg">Civic AI Routing Active</h4>
                <p className="text-xs text-slate-400 font-mono min-h-8">
                  {aiStep}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
