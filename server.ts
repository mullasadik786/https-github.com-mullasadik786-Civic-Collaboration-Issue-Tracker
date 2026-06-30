import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { Issue, Comment, TimelineEvent, ResolutionPlan, IssueStatus, UrgencyLevel, Contributor } from './src/types.js';

// Load/Save Contributors
const CONTRIBUTORS_FILE = path.join(process.cwd(), 'contributors.json');
let contributorsStore: Contributor[] = [];

const INITIAL_CONTRIBUTORS: Contributor[] = [
  {
    id: 'con-1',
    name: 'Sris K. (You)',
    email: 'sriskms786@gmail.com',
    points: 420,
    reportsCount: 8,
    verificationsCount: 22,
    badge: 'Gold Contributor',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'con-5',
    name: 'urban_hero22',
    email: 'urban_hero22@gmail.com',
    points: 310,
    reportsCount: 4,
    verificationsCount: 12,
    badge: 'Silver Contributor',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'con-2',
    name: 'Aarav Sharma',
    email: 'aarav@neighborhood.org',
    points: 280,
    reportsCount: 5,
    verificationsCount: 15,
    badge: 'Silver Guardian',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'con-3',
    name: 'Priya Patel',
    email: 'priya@civic.net',
    points: 150,
    reportsCount: 3,
    verificationsCount: 8,
    badge: 'Bronze Ranger',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'con-4',
    name: 'Rohan Das',
    email: 'rohan.das@citizen.org',
    points: 90,
    reportsCount: 2,
    verificationsCount: 4,
    badge: 'Local Hero',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
  }
];

function loadContributors(): Contributor[] {
  try {
    if (fs.existsSync(CONTRIBUTORS_FILE)) {
      const raw = fs.readFileSync(CONTRIBUTORS_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (error) {
    console.error('Failed to load contributors from disk:', error);
  }
  fs.writeFileSync(CONTRIBUTORS_FILE, JSON.stringify(INITIAL_CONTRIBUTORS, null, 2), 'utf8');
  return INITIAL_CONTRIBUTORS;
}

function saveContributors() {
  try {
    fs.writeFileSync(CONTRIBUTORS_FILE, JSON.stringify(contributorsStore, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to save contributors to disk:', error);
  }
}

function getSimulatedWard(latitude: number, longitude: number): string {
  const val = Math.floor((Math.abs(latitude) + Math.abs(longitude)) * 1000) % 4;
  switch (val) {
    case 0: return 'Ward 15 - Central Core';
    case 1: return 'Ward 22 - West Sunset';
    case 2: return 'Ward 8 - South Mission';
    case 3: default: return 'Ward 4 - North Richmond';
  }
}

function populateMetadata(issues: Issue[]): Issue[] {
  return issues.map(i => {
    if (!i.ward) {
      i.ward = getSimulatedWard(i.latitude, i.longitude);
    }
    if (i.crowdfund === undefined) {
      if (i.status === 'In Progress' || i.status === 'Approved') {
        const isRoad = i.category.toLowerCase().includes('road') || i.category.toLowerCase().includes('sidewalk');
        const target = isRoad ? 1200 : 600;
        i.crowdfund = {
          targetAmount: target,
          raisedAmount: Math.floor(target * 0.4 + Math.random() * target * 0.2),
          itemNeeded: isRoad ? "Eco-friendly Pothole Paving Asphalt Pack" : "Smart solar boulevard lighting suite",
          backerCount: 8,
          backers: [
            { email: 'priya@civic.net', name: 'Priya Patel', amount: 50, pledgeDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
            { email: 'aarav@neighborhood.org', name: 'Aarav Sharma', amount: 100, pledgeDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() }
          ]
        };
      } else {
        i.crowdfund = null;
      }
    }
    return i;
  });
}

function addPoints(email: string, points: number, isReport = false, isVerification = false) {
  let c = contributorsStore.find(x => x.email.toLowerCase() === email.toLowerCase());
  if (!c) {
    const namePart = email.split('@')[0];
    c = {
      id: `con-${Math.random().toString(36).substring(2, 9)}`,
      name: namePart.charAt(0).toUpperCase() + namePart.slice(1),
      email: email,
      points: 0,
      reportsCount: 0,
      verificationsCount: 0,
      badge: 'Local Hero',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'
    };
    contributorsStore.push(c);
  }
  c.points += points;
  if (isReport) c.reportsCount += 1;
  if (isVerification) c.verificationsCount += 1;

  if (c.points >= 400) c.badge = 'Gold Contributor';
  else if (c.points >= 250) c.badge = 'Silver Guardian';
  else if (c.points >= 120) c.badge = 'Bronze Ranger';
  else c.badge = 'Local Hero';

  saveContributors();
}

// Setup Gemini Client on Server-Side
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
} else {
  console.warn('GEMINI_API_KEY environment variable is not defined. AI automation features will run in simulation mode.');
}

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;
const DATA_FILE = path.join(process.cwd(), 'data.json');

// Initial seed data to make the platform feel alive immediately
const INITIAL_ISSUES: Issue[] = [
  {
    id: 'iss-101',
    title: 'Major Active Pothole Blocking Commuters',
    description: 'A deep, 1.5-meter pothole has opened up on the main lane of 4th Avenue near Elm Street. Several cars have suffered tire blowouts in the past 24 hours. The metal rebar underneath is starting to become exposed. Commuters are swerving dangerously to avoid it.',
    category: 'Roads & Sidewalks',
    urgency: 'High',
    status: 'In Progress',
    latitude: 37.7749,
    longitude: -122.4194,
    address: '420 4th Avenue, San Francisco, CA',
    reportedBy: 'sriskms786@gmail.com',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    upvotes: 12,
    downvotes: 0,
    ward: 'Ward 15 - Central Core',
    comments: [
      {
        id: 'c1',
        author: 'John Doe (Citizen)',
        text: 'I hit this pothole yesterday evening and it nearly ruined my wheel alignment! Glad someone reported it.',
        createdAt: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000).toISOString(),
        role: 'citizen'
      },
      {
        id: 'c2',
        author: 'Official Responder',
        text: 'Crews have been dispatched to place safety cones around the pothole. Asphalt filling is scheduled for tomorrow.',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        role: 'official'
      }
    ],
    timeline: [
      {
        id: 't1',
        status: 'Reporting',
        description: 'Issue reported by community member.',
        updatedBy: 'sriskms786@gmail.com',
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't2',
        status: 'Approved',
        description: 'Community consensus reached. Automated work order generated.',
        updatedBy: 'System Engine',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't3',
        status: 'In Progress',
        description: 'Assigned to Public Works Department. Road safety markers positioned.',
        updatedBy: 'Official Responder',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    resolutionPlan: {
      department: 'Department of Public Works',
      steps: [
        'Place high-visibility safety barriers around the pothole.',
        'Clean out loose debris, water, and compromised asphalt from the pit.',
        'Apply high-durability cold-mix or hot-mix asphalt binder.',
        'Compact and level the surface using heavy steam rollers.',
        'Conduct a final surface smoothness test and paint lanes if necessary.'
      ],
      estimatedCost: '$450 - $600',
      estimatedDuration: '2 business days',
      aiRecommendation: 'This is a high-traffic roadway. Recommend performing repairs during off-peak hours (10:00 PM to 5:00 AM) to minimize lane closure disruption.'
    },
    imageUrl: 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=600&q=80',
    resolvedImageUrl: null,
    aiConfidence: 0.96
  },
  {
    id: 'iss-102',
    title: 'Illegal Waste Dumping behind Municipal Park',
    description: 'Several industrial-size garbage bags, old computer monitors, and two discarded mattresses have been left in the creek bed behind Oakwood Park. This is starting to attract rodents and is contaminating local stormwater run-offs.',
    category: 'Waste & Sanitation',
    urgency: 'High',
    status: 'Validating',
    latitude: 37.7833,
    longitude: -122.4167,
    address: 'Oakwood Community Park, North Trail entrance',
    reportedBy: 'clara.m@citymail.com',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    upvotes: 4,
    downvotes: 1,
    ward: 'Ward 15 - Central Core',
    comments: [
      {
        id: 'c3',
        author: 'NatureLover99',
        text: 'This is awful. Kids play right by the creek trail! I will walk by and help take photos if needed.',
        createdAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
        role: 'citizen'
      }
    ],
    timeline: [
      {
        id: 't4',
        status: 'Reporting',
        description: 'Issue reported with description and geolocated pins.',
        updatedBy: 'clara.m@citymail.com',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    resolutionPlan: {
      department: 'Environmental Services Bureau',
      steps: [
        'Secure the park creek entrance to prevent safety hazards.',
        'Sort hazardous electronics (monitors) from general bulk garbage.',
        'Haul garbage bags and mattresses to the municipal processing plant.',
        'Check creek water quality for immediate biochemical contamination.',
        'Set up dummy cameras or illegal dumping warning signs.'
      ],
      estimatedCost: '$800 - $1,200',
      estimatedDuration: '4 business days',
      aiRecommendation: 'Consider engaging the Oakwood Neighborhood Watch to schedule voluntary trail cleanups and monitor illegal truck access points.'
    },
    imageUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80',
    resolvedImageUrl: null,
    aiConfidence: 0.91
  },
  {
    id: 'iss-103',
    title: 'Flickering and Broken Streetlights on Pine Street Boulevard',
    description: 'Three consecutive streetlights are completely dead, and two others are flickering rapidly like a strobe light on the 1800-block of Pine Street. It makes the sidewalk extremely dark, and residents feel unsafe walking at night.',
    category: 'Street Lighting',
    urgency: 'Medium',
    status: 'Resolved',
    latitude: 37.7699,
    longitude: -122.4468,
    address: '1820 Pine Street, San Francisco, CA',
    reportedBy: 'neighborhood_patrol@gmail.com',
    createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), // 6 days ago
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    upvotes: 9,
    downvotes: 0,
    ward: 'Ward 22 - West Sunset',
    comments: [
      {
        id: 'c4',
        author: 'Official Electrician',
        text: 'Work completed. Bulb fixtures replaced with high-efficiency long-life LED lights. Photo of resolved street attached.',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        role: 'official'
      }
    ],
    timeline: [
      {
        id: 't5',
        status: 'Reporting',
        description: 'Created streetlight outage request.',
        updatedBy: 'neighborhood_patrol@gmail.com',
        createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't6',
        status: 'Approved',
        description: 'Community votes confirmed lighting safety risk.',
        updatedBy: 'System Engine',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't7',
        status: 'In Progress',
        description: 'Power grid technician dispatched to evaluate poles.',
        updatedBy: 'Municipal Lighting Corp',
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't8',
        status: 'Resolved',
        description: 'Fuses and LED heads replaced. Boulevard fully lit.',
        updatedBy: 'Official Electrician',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    resolutionPlan: {
      department: 'Municipal Electrical Grid Division',
      steps: [
        'Conduct a voltage load diagnostic on Pine Street electrical lines.',
        'Climb poles and replace burned out sodium-vapor bulbs.',
        'Install new energy-efficient LED fixtures.',
        'Secure pole junction plates to prevent water seepage.',
        'Perform nighttime light lux verification.'
      ],
      estimatedCost: '$300 - $450',
      estimatedDuration: '1 business day',
      aiRecommendation: 'Transitioning Pine Street to smart connected LEDs will enable automatic remote failure detection, reducing citizen reporting lag.'
    },
    imageUrl: 'https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=600&q=80',
    resolvedImageUrl: 'https://images.unsplash.com/photo-1542640244-7e672d6cef21?auto=format&fit=crop&w=600&q=80',
    aiConfidence: 0.98
  },
  {
    id: 'iss-104',
    title: 'Clean-up Drive & Trash Cans for Oakwood Creek Bed',
    description: 'Organizing a neighborhood cleanup and installing 4 high-durability steel garbage receptacles along the park creek bed trail to prevent illegal trash dumping.',
    category: 'Waste & Sanitation',
    urgency: 'Medium',
    status: 'Approved',
    latitude: 37.7812,
    longitude: -122.4182,
    address: 'Oakwood Creek Bed Trail, San Francisco, CA',
    reportedBy: 'sriskms786@gmail.com',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    upvotes: 5,
    downvotes: 0,
    ward: 'Ward 15 - Central Core',
    comments: [
      {
        id: 'c5',
        author: 'Sris K. (Citizen)',
        text: 'This is our Project #01 micro-project. We need simple trash bins and bags to clear out the creek bed.',
        createdAt: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
        role: 'citizen'
      }
    ],
    timeline: [
      {
        id: 't9',
        status: 'Reporting',
        description: 'Initiated neighborhood micro-project claim.',
        updatedBy: 'sriskms786@gmail.com',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't10',
        status: 'Approved',
        description: 'Approved by district supervisor. Crowdfunding activated.',
        updatedBy: 'System Engine',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    resolutionPlan: {
      department: 'Environmental Services Bureau',
      steps: [
        'Assemble a volunteer team of 10 local residents.',
        'Procure 4 commercial-grade weather-proof metal waste bins.',
        'Clear out plastic debris from creek bed slopes.',
        'Install bins at intervals of 100 meters along the trail.'
      ],
      estimatedCost: '$150',
      estimatedDuration: '1 weekend day',
      aiRecommendation: 'This crowdfunding target has been approved for 1-to-1 matching points by our Municipal Civic Fund.'
    },
    imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=80',
    resolvedImageUrl: null,
    aiConfidence: 0.94,
    crowdfund: {
      targetAmount: 150,
      raisedAmount: 65,
      itemNeeded: 'Clean-up Drive & Steel Trash Cans',
      backerCount: 3,
      backers: [
        { email: 'sriskms786@gmail.com', name: 'Sris K.', amount: 25, pledgeDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
        { email: 'urban_hero22@gmail.com', name: 'urban_hero22', amount: 25, pledgeDate: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString() },
        { email: 'priya@civic.net', name: 'Priya Patel', amount: 15, pledgeDate: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString() }
      ]
    }
  },
  {
    id: 'iss-105',
    title: 'Dangerous Sewer Clog and Waste Build-up in Market Lane',
    description: 'Three major sewer inlets are completely filled with plastic debris and commercial waste. Water overflows into local shops whenever it rains.',
    category: 'Water & Utilities',
    urgency: 'High',
    status: 'Validating',
    latitude: 37.7592,
    longitude: -122.4112,
    address: 'Market Lane commercial center, San Francisco, CA',
    reportedBy: 'urban_hero22@gmail.com',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    upvotes: 2,
    downvotes: 0,
    ward: 'Ward 8 - South Mission',
    comments: [],
    timeline: [
      {
        id: 't11',
        status: 'Reporting',
        description: 'Reported blocked storm water sewers.',
        updatedBy: 'urban_hero22@gmail.com',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    resolutionPlan: {
      department: 'Department of Water & Sewage Systems',
      steps: [
        'Deploy high-pressure industrial vacuum trucks.',
        'Manual extraction of heavy plastic debris blocks.',
        'Perform sewage flow analysis under peak stress.',
        'Apply safety grate mesh to prevent future bottle blockage.'
      ],
      estimatedCost: '$950',
      estimatedDuration: '3 business days',
      aiRecommendation: 'This ward is flagged as a Neglected Zone due to falling below response SLAs. Direct maintenance intervention is urgently required.'
    },
    imageUrl: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=600&q=80',
    resolvedImageUrl: null,
    aiConfidence: 0.91
  }
];

// Load issues from JSON file or seed defaults
function loadIssues(): Issue[] {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      return populateMetadata(JSON.parse(raw));
    }
  } catch (error) {
    console.error('Failed to load issues from disk, seeding defaults:', error);
  }
  // Seeding defaults
  const populated = populateMetadata(INITIAL_ISSUES);
  saveIssues(populated);
  return populated;
}

function saveIssues(issues: Issue[]) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(issues, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to save issues to disk:', error);
  }
}

let issuesStore: Issue[] = loadIssues();

// --- API ROUTES ---

// 1. Get all issues
app.get('/api/issues', (req, res) => {
  res.json(issuesStore);
});

// 2. Report a new issue with optional AI analysis
app.post('/api/issues', async (req, res) => {
  const { title, description, category, urgency, latitude, longitude, address, reportedBy, imageUrl } = req.body;

  if (!title || !description) {
    return res.status(400).json({ error: 'Title and description are required.' });
  }

  const newIssueId = `iss-${Math.floor(100000 + Math.random() * 900000)}`;
  const latVal = latitude || (37.75 + Math.random() * 0.05);
  const lngVal = longitude || (-122.45 + Math.random() * 0.05);
  const assignedWard = getSimulatedWard(Number(latVal), Number(lngVal));

  const initialIssue: Issue = {
    id: newIssueId,
    title,
    description,
    category: category || 'General Civic Concern',
    urgency: urgency || 'Medium',
    status: 'Reporting',
    latitude: Number(latVal),
    longitude: Number(lngVal),
    address: address || 'Current Location',
    reportedBy: reportedBy || 'anonymous@citizen.org',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    upvotes: 0,
    downvotes: 0,
    comments: [],
    timeline: [
      {
        id: `t-${Math.random().toString(36).substring(2, 9)}`,
        status: 'Reporting',
        description: 'Issue reported to the platform.',
        updatedBy: reportedBy || 'Citizen',
        createdAt: new Date().toISOString(),
      }
    ],
    resolutionPlan: null,
    imageUrl: imageUrl || null,
    resolvedImageUrl: null,
    aiConfidence: 0.5,
    ward: assignedWard,
    crowdfund: null
  };

  // Run Server-Side Gemini automation (Multimodal capable for photo severity analysis!)
  if (ai) {
    try {
      console.log(`Analyzing community report via Gemini: "${title}" (multimodal mode if image uploaded)`);
      
      const issueAnalysisSchema = {
        type: Type.OBJECT,
        properties: {
          isLegitimate: {
            type: Type.BOOLEAN,
            description: "Whether the text represents a genuine public/civic community issue (e.g. road repair, waste, utility outage, safety risk) rather than spam, advertisement, personal disputes, or gibberish."
          },
          suggestedCategory: {
            type: Type.STRING,
            description: "One of: Roads & Sidewalks, Waste & Sanitation, Public Safety, Water & Utilities, Parks & Environment, Street Lighting"
          },
          suggestedUrgency: {
            type: Type.STRING,
            description: "One of: Low, Medium, High, Critical"
          },
          aiConfidence: {
            type: Type.NUMBER,
            description: "A confidence rating of your categorization between 0.0 and 1.0"
          },
          resolutionPlan: {
            type: Type.OBJECT,
            properties: {
              department: {
                type: Type.STRING,
                description: "The name of a logical municipal department responsible (e.g., Sanitation Bureau, Department of Works)"
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "4 to 6 logical, sequentially structured operational action steps to resolve the issue."
              },
              estimatedCost: {
                type: Type.STRING,
                description: "Realistic cost bracket based on public works data (e.g., '$200 - $400')"
              },
              estimatedDuration: {
                type: Type.STRING,
                description: "Estimated turnaround time (e.g., '3 business days', '2 weeks')"
              },
              aiRecommendation: {
                type: Type.STRING,
                description: "Brief civic safety tip or voluntary action recommendation for nearby community residents, referencing visual damage details if an image is attached."
              }
            },
            required: ["department", "steps", "estimatedCost", "estimatedDuration", "aiRecommendation"]
          }
        },
        required: ["isLegitimate", "suggestedCategory", "suggestedUrgency", "aiConfidence", "resolutionPlan"]
      };

      const systemPrompt = `You are an advanced municipal automation and civic planning assistant. Your goal is to review community issues, classify them accurately, filter spam, estimate physical depth and scale from photos (if provided), and produce actionable step-by-step resolution blueprints.`;

      const promptText = `Review this community service report filed by a citizen.
Title: "${title}"
Description: "${description}"
User Selected Category: "${category || 'None'}"
User Selected Urgency: "${urgency || 'None'}"
Assigned Ward Sector: "${assignedWard}"

If an image is attached, analyze the image to estimate physical metrics (e.g., depth of pothole, volume of trash, hazard boundaries) and use that visual analysis to assign the correct urgency and detail the steps.

Perform the following tasks:
1. Validate if the report is a legitimate, real civic concern. If it is gibberish, spam, commercial advertising, or a purely private matter, mark isLegitimate as false.
2. Formulate the recommended category, recommended urgency (Low, Medium, High, Critical), and write a detailed resolution plan. Make the steps very specific to this exact issue.`;

      let contentsPayload: any[] = [promptText];

      // Parse and attach base64 image data for genuine multimodal inspection
      if (imageUrl && imageUrl.startsWith('data:image/')) {
        const parts = imageUrl.split(';base64,');
        if (parts.length === 2) {
          const mimeType = parts[0].split(':')[1];
          const data = parts[1];
          contentsPayload.push({
            inlineData: {
              mimeType,
              data
            }
          });
          console.log('Sending multimodal payload with attached citizen photo to Gemini...');
        }
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: contentsPayload,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: issueAnalysisSchema,
        }
      });

      const analysisText = response.text;
      if (analysisText) {
        const analysis = JSON.parse(analysisText.trim());
        
        initialIssue.aiConfidence = analysis.aiConfidence || 0.85;
        
        if (!analysis.isLegitimate) {
          // Flag as Spam
          initialIssue.status = 'Spam';
          initialIssue.category = 'Spam / Filtered';
          initialIssue.timeline.push({
            id: `t-spam-${Date.now()}`,
            status: 'Spam',
            description: 'Automated Shield: AI flagged report as advertising, off-topic, or private dispute.',
            updatedBy: 'AI Moderator',
            createdAt: new Date().toISOString()
          });
          initialIssue.comments.push({
            id: `c-spam-${Date.now()}`,
            author: 'AI Moderator',
            text: 'System Note: This submission failed civic relevance filters. If you believe this is an error, please request manual official validation.',
            createdAt: new Date().toISOString(),
            role: 'system'
          });
        } else {
          // Populate AI Categorization & Resolution Blueprint
          if (analysis.suggestedCategory) initialIssue.category = analysis.suggestedCategory;
          if (analysis.suggestedUrgency) initialIssue.urgency = analysis.suggestedUrgency as UrgencyLevel;
          initialIssue.resolutionPlan = analysis.resolutionPlan;
          initialIssue.status = 'Validating'; // Shift to active validation
          
          initialIssue.timeline.push({
            id: `t-ai-${Date.now()}`,
            status: 'Validating',
            description: `Intelligent Analysis: Auto-routed to ${analysis.resolutionPlan.department}. Resolution blueprint generated.`,
            updatedBy: 'Civic AI Engine',
            createdAt: new Date().toISOString()
          });
        }
      }
    } catch (error) {
      console.error('Gemini analysis failed, executing fallback auto-plan:', error);
      // Fallback local simulation plan if Gemini fails
      initialIssue.aiConfidence = 0.7;
      initialIssue.status = 'Validating';
      initialIssue.resolutionPlan = {
        department: 'General Services Administration',
        steps: [
          'Log complaint in municipal ticketing registry.',
          'Schedule an on-site field survey by community inspectors.',
          'Formulate and dispatch necessary contractor workorders.',
          'Inspect completed repairs.'
        ],
        estimatedCost: '$250 - $500',
        estimatedDuration: '5 business days',
        aiRecommendation: 'Stay safe. Keep a safe distance from active physical damage or sanitation hazards.'
      };
    }
  } else {
    // Simulated Local AI when Gemini key is missing
    console.log('Running issue creation in simulated AI mode');
    initialIssue.aiConfidence = 0.8;
    initialIssue.status = 'Validating';
    initialIssue.resolutionPlan = {
      department: category ? `${category} Division` : 'Department of Public Services',
      steps: [
        'Conduct immediate location safety assessment.',
        'Assign municipal response team to clean/repair the site.',
        'Validate material and safety compliance.',
        'Verify resolution and notify community sponsors.'
      ],
      estimatedCost: urgency === 'Critical' ? '$1,500 - $3,000' : '$300 - $600',
      estimatedDuration: urgency === 'Critical' ? '1-2 business days' : '5-7 business days',
      aiRecommendation: 'Simulated AI Recommendation: Maintain awareness of nearby hazards. Share this report with local residents to gather validation upvotes.'
    };
  }

  // Award contribution points to reporter! (+25 points)
  if (initialIssue.reportedBy) {
    addPoints(initialIssue.reportedBy, 25, true, false);
  }

  issuesStore.unshift(initialIssue);
  saveIssues(issuesStore);
  res.status(201).json(initialIssue);
});

// 3. Upvote or Downvote an issue
app.post('/api/issues/:id/vote', (req, res) => {
  const { id } = req.params;
  const { type, voterEmail } = req.body; // type can be 'up' or 'down'

  const issue = issuesStore.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: 'Issue not found.' });
  }

  if (type === 'up') {
    issue.upvotes += 1;
    
    // Reward voter with points for verification (+10 points)
    if (voterEmail) {
      addPoints(voterEmail, 10, false, true);
    }

    // Upvote Escalation Engine Bumps Urgency
    let urgencyBumped = false;
    const oldUrgency = issue.urgency;

    if (issue.upvotes >= 10 && issue.urgency !== 'Critical') {
      issue.urgency = 'Critical';
      urgencyBumped = true;
      // Bonus points to reporter for creating a heavily backed issue!
      if (issue.reportedBy) {
        addPoints(issue.reportedBy, 20);
      }
    } else if (issue.upvotes >= 5 && (issue.urgency === 'Low' || issue.urgency === 'Medium')) {
      issue.urgency = 'High';
      urgencyBumped = true;
      if (issue.reportedBy) {
        addPoints(issue.reportedBy, 10);
      }
    }

    if (urgencyBumped) {
      issue.timeline.push({
        id: `t-esc-${Date.now()}`,
        status: issue.status,
        description: `🚨 Citizen Escalation: Active community upvotes reached ${issue.upvotes}. Urgency level upgraded from ${oldUrgency} to ${issue.urgency}.`,
        updatedBy: 'Citizen Escalation Engine',
        createdAt: new Date().toISOString()
      });
      issue.comments.push({
        id: `c-esc-${Date.now()}`,
        author: 'Escalation Monitor',
        text: `CRITICAL COMMUNITY VOICE: This issue has received heavy resident backing (${issue.upvotes} upvotes) and is officially escalated to ${issue.urgency} urgency! Department notified for rapid dispatch.`,
        createdAt: new Date().toISOString(),
        role: 'system'
      });
    }

    // Autopromote issue status based on upvotes to simulate active community collaboration!
    if (issue.status === 'Validating' && issue.upvotes >= 5) {
      issue.status = 'Approved';
      issue.timeline.push({
        id: `t-vote-${Date.now()}`,
        status: 'Approved',
        description: `Community Consensus reached! Received ${issue.upvotes} validation votes. Escalated to municipal agenda.`,
        updatedBy: 'Platform Consensus Engine',
        createdAt: new Date().toISOString()
      });
      issue.comments.push({
        id: `c-vote-${Date.now()}`,
        author: 'Consensus Tracker',
        text: 'This issue has been approved by community voting and placed in the official backlog queue.',
        createdAt: new Date().toISOString(),
        role: 'system'
      });
    }
  } else if (type === 'down') {
    issue.downvotes += 1;
    if (issue.downvotes >= 5 && issue.status !== 'Spam') {
      issue.status = 'Spam';
      issue.timeline.push({
        id: `t-votedown-${Date.now()}`,
        status: 'Spam',
        description: 'Issue flagged and marked as spam due to community counter-validation.',
        updatedBy: 'Platform Moderation Engine',
        createdAt: new Date().toISOString()
      });
    }
  }

  issue.updatedAt = new Date().toISOString();
  saveIssues(issuesStore);
  res.json(issue);
});

// 4. Add Comment
app.post('/api/issues/:id/comment', (req, res) => {
  const { id } = req.params;
  const { author, text, role, imageUrl } = req.body;

  if (!author || !text) {
    return res.status(400).json({ error: 'Author and text are required.' });
  }

  const issue = issuesStore.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: 'Issue not found.' });
  }

  const newComment: Comment = {
    id: `c-${Math.random().toString(36).substring(2, 9)}`,
    author,
    text,
    createdAt: new Date().toISOString(),
    role: role || 'citizen',
    imageUrl: imageUrl || null
  };

  issue.comments.push(newComment);

  // Award points to the contributor! (+5 points)
  if (author) {
    addPoints(author, 5);
  }

  issue.updatedAt = new Date().toISOString();
  saveIssues(issuesStore);
  res.status(201).json(newComment);
});

// 5. Update Status manually (Officials)
app.post('/api/issues/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, updater, note, resolvedImageUrl } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Status is required.' });
  }

  const issue = issuesStore.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: 'Issue not found.' });
  }

  issue.status = status as IssueStatus;
  issue.updatedAt = new Date().toISOString();

  if (resolvedImageUrl) {
    issue.resolvedImageUrl = resolvedImageUrl;
  }

  // Add timeline record
  issue.timeline.push({
    id: `t-status-${Date.now()}`,
    status: status as IssueStatus,
    description: note || `Status updated to ${status} by official authority.`,
    updatedBy: updater || 'Official Representative',
    createdAt: new Date().toISOString()
  });

  // Add a comment from authority
  if (note) {
    issue.comments.push({
      id: `c-note-${Date.now()}`,
      author: updater || 'City Official',
      text: `Official Status Update: ${note}`,
      createdAt: new Date().toISOString(),
      role: 'official'
    });
  }

  // Award bonus points (+50 points) to the original reporter when an issue is resolved!
  if (status === 'Resolved' && issue.reportedBy) {
    addPoints(issue.reportedBy, 50);
  }

  saveIssues(issuesStore);
  res.json(issue);
});

// 5.0. Reallocate crews to neglected ward
app.post('/api/wards/reallocate-crews', (req, res) => {
  const { toWard } = req.body;
  if (!toWard) {
    return res.status(400).json({ error: 'toWard parameter is required.' });
  }

  // Find all active issues in that ward
  const targetIssues = issuesStore.filter(i => i.ward === toWard && i.status !== 'Resolved' && i.status !== 'Spam');

  targetIssues.forEach(issue => {
    issue.status = 'In Progress';
    issue.updatedAt = new Date().toISOString();
    
    issue.timeline.push({
      id: `t-realloc-${Date.now()}`,
      status: 'In Progress',
      description: `Emergency crew re-allocation order from Central Core. Special taskforce dispatched to clear bottlenecks.`,
      updatedBy: 'Municipal Emergency Dispatch',
      createdAt: new Date().toISOString()
    });

    issue.comments.push({
      id: `c-realloc-${Date.now()}`,
      author: 'City Supervisor (Official)',
      text: `DIRECTIVE: Contractor Crew #12 has been re-routed from Central Core to immediately resolve this critical safety issue.`,
      createdAt: new Date().toISOString(),
      role: 'official'
    });
  });

  saveIssues(issuesStore);
  res.json({ success: true, updatedCount: targetIssues.length });
});

// 5.1. Get Contributors list for Gamified Leaderboard
app.get('/api/contributors', (req, res) => {
  res.json(contributorsStore);
});

// 5.2. Pledge money to an active issue micro-crowdfunding campaign
app.post('/api/issues/:id/crowdfund', (req, res) => {
  const { id } = req.params;
  const { email, name, amount } = req.body;

  const issue = issuesStore.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: 'Issue not found.' });
  }

  if (!issue.crowdfund) {
    const isRoad = issue.category.toLowerCase().includes('road') || issue.category.toLowerCase().includes('sidewalk');
    const target = isRoad ? 1200 : 600;
    issue.crowdfund = {
      targetAmount: target,
      raisedAmount: 0,
      itemNeeded: isRoad ? "Eco-friendly Pothole Paving Asphalt Pack" : "Smart solar boulevard lighting suite",
      backerCount: 0,
      backers: []
    };
  }

  const amt = Number(amount) || 25;
  issue.crowdfund.raisedAmount += amt;
  issue.crowdfund.backerCount += 1;
  issue.crowdfund.backers.unshift({
    email: email || 'anonymous@citizen.org',
    name: name || 'Generous Neighbor',
    amount: amt,
    pledgeDate: new Date().toISOString()
  });

  // Add timeline entry
  issue.timeline.push({
    id: `t-crowd-${Date.now()}`,
    status: issue.status,
    description: `💖 Micro-funding Pledge: ${name || 'A neighbor'} contributed $${amt} to "${issue.crowdfund.itemNeeded}".`,
    updatedBy: name || 'Community Backer',
    createdAt: new Date().toISOString()
  });

  // Add a system note comment
  issue.comments.push({
    id: `c-crowd-${Date.now()}`,
    author: 'Crowdfunding Monitor',
    text: `PLEDGE RECEIVED: ${name || 'A neighbor'} chipped in $${amt}! Total raised is now $${issue.crowdfund.raisedAmount} of the $${issue.crowdfund.targetAmount} goal for "${issue.crowdfund.itemNeeded}".`,
    createdAt: new Date().toISOString(),
    role: 'system'
  });

  // Award gamification points to the backer! (+10 + 0.5 points per dollar)
  if (email) {
    const pointsAwarded = 15 + Math.floor(amt * 0.5);
    addPoints(email, pointsAwarded);
  }

  issue.updatedAt = new Date().toISOString();
  saveIssues(issuesStore);
  res.json(issue);
});

// 5.3. AI Duplicate Detection Scan
app.post('/api/issues/check-duplicate', async (req, res) => {
  const { title, description } = req.body;

  if (!title || !description) {
    return res.status(400).json({ error: 'Title and description are required.' });
  }

  if (ai) {
    try {
      const activeIssuesSummary = issuesStore
        .filter(i => i.status !== 'Resolved' && i.status !== 'Spam')
        .slice(0, 15) // Limit active context for quick processing
        .map(i => `ID: ${i.id}, Title: "${i.title}", Description: "${i.description.substring(0, 80)}...", Category: "${i.category}"`)
        .join('\n');

      const duplicateSchema = {
        type: Type.OBJECT,
        properties: {
          isDuplicate: {
            type: Type.BOOLEAN,
            description: "true if this newly described issue matches or represents the exact same physical hazard as one of the active reports listed."
          },
          matchingIssueId: {
            type: Type.STRING,
            description: "The ID of the matching issue if isDuplicate is true, otherwise empty string."
          },
          similarityScore: {
            type: Type.NUMBER,
            description: "Confidence/similarity rating between 0.0 and 1.0"
          },
          aiExplanation: {
            type: Type.STRING,
            description: "A short human-friendly description comparing the reports, e.g., 'This report matches the water leak at Elm St that was reported 2 days ago.'"
          }
        },
        required: ["isDuplicate", "matchingIssueId", "similarityScore", "aiExplanation"]
      };

      const prompt = `We are running a civic integrity scan to prevent duplicate citizen complaints.
Compare this incoming report with our list of active reports.

INCOMING REPORT:
Title: "${title}"
Description: "${description}"

ACTIVE REPORTS:
${activeIssuesSummary}

Is this incoming report a duplicate of one of our active reports? Answer in structured JSON.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: duplicateSchema,
          temperature: 0.1
        }
      });

      const text = response.text;
      if (text) {
        return res.json(JSON.parse(text.trim()));
      }
    } catch (error) {
      console.error('AI duplicate check failed, executing local fallback:', error);
    }
  }

  // Fallback local matching
  const lowerTitle = title.toLowerCase();
  const match = issuesStore.find(i => 
    i.status !== 'Resolved' && i.status !== 'Spam' &&
    (i.title.toLowerCase().includes(lowerTitle) || lowerTitle.includes(i.title.toLowerCase()))
  );

  if (match) {
    return res.json({
      isDuplicate: true,
      matchingIssueId: match.id,
      similarityScore: 0.82,
      aiExplanation: `Text similarity scan flagged a matching title/hazard: "${match.title}". We suggest upvoting the existing report to escalate it.`
    });
  }

  res.json({
    isDuplicate: false,
    matchingIssueId: '',
    similarityScore: 0.0,
    aiExplanation: 'No overlapping reports detected.'
  });
});

// 6. Reset & Seed DB Endpoint for quick testing/validation
app.post('/api/issues/seed', (req, res) => {
  issuesStore = [...INITIAL_ISSUES];
  saveIssues(issuesStore);
  res.json({ message: 'Database successfully re-seeded to high-fidelity defaults!', issues: issuesStore });
});

// 7. Generate a comprehensive AI Civic Summary Report for PDF Export
app.post('/api/gemini/generate-report', async (req, res) => {
  const { selectedIds, reportTitle, reportAuthor } = req.body;

  if (!selectedIds || !Array.isArray(selectedIds) || selectedIds.length === 0) {
    return res.status(400).json({ error: 'An array of selected issue IDs is required.' });
  }

  const targetIssues = issuesStore.filter(i => selectedIds.includes(i.id));
  if (targetIssues.length === 0) {
    return res.status(404).json({ error: 'No matching issues found for report generation.' });
  }

  const titleStr = reportTitle || 'Community Civic Progress & Impact Report';
  const authorStr = reportAuthor || 'sriskms786@gmail.com';

  if (ai) {
    try {
      const issueDetailsSummary = targetIssues.map((issue, idx) => `
Issue #${idx + 1}: ${issue.title}
- Category: ${issue.category}
- Urgency: ${issue.urgency}
- Current Status: ${issue.status}
- Location: ${issue.address} (Coordinates: ${issue.latitude}, ${issue.longitude})
- Community Votes: Upvotes: ${issue.upvotes}, Downvotes: ${issue.downvotes}
- Department In Charge: ${issue.resolutionPlan?.department || 'N/A'}
- Resolution Budget: ${issue.resolutionPlan?.estimatedCost || 'N/A'}
- Action Steps: ${issue.resolutionPlan?.steps?.join(' -> ') || 'N/A'}
- Description: ${issue.description}
      `).join('\n---\n');

      const reportPrompt = `You are a Municipal Data Analyst and Civic Engagement Expert. Compile a highly professional, comprehensive Civic Progress and Impact Report for the community based on the following reported issues.

Report Specifications:
- Title: ${titleStr}
- Compiled By: ${authorStr} (Civic Engagement Coordinator)
- Total Selected Reports: ${targetIssues.length}

Issues to Summarize:
${issueDetailsSummary}

Please structure the report in professional Markdown with these exact sections:
1. **Executive Summary**: A high-level view of current municipal health, community response engagement rates, and key findings.
2. **Aggregated Budgetary Impact**: Sum or group the estimated costs of resolving these issues, detailing resource allocation requirements.
3. **Action Plan & Department Routing**: Synthesize which city departments are most heavily loaded and give 3 general policy recommendations for preventative maintenance.
4. **Issue-by-Issue Breakthrough**: A beautiful markdown summary list of each selected issue, its citizen involvement (votes/comments), and its designated step-by-step resolution status.
5. **Community Empowerment Safety Advisory**: AI-driven safety recommendations for nearby residents during the active works period.

Ensure the tone is warm, objective, encouraging civic participation, and deeply analytical.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: reportPrompt,
        config: {
          systemInstruction: 'You are an elite urban planner and municipal analyst. You write beautifully formatted, analytical, and highly structured markdown reports that citizens and government councils use for city progress evaluations.'
        }
      });

      res.json({ reportMarkdown: response.text });
    } catch (error) {
      console.error('Failed to generate report using Gemini:', error);
      res.status(500).json({ error: 'AI report generation failed. Running simulated fallback.' });
    }
  } else {
    // Return Simulated beautiful Markdown Report if Gemini API is offline
    const markdownFallback = `
# ${titleStr}
**Date:** ${new Date().toLocaleDateString()}  
**Compiled By:** ${authorStr} (Simulated AI Engine)  
**Scope:** Community Civic Integrity Audit (${targetIssues.length} active issues analyzed)

---

## 1. Executive Summary
This report analyzes community engagement and infrastructure response on active reports filed by citizens. 
By compiling public validation votes and automated resolution steps, we can track real-time accountability and ensure civic resources are routed to the highest-urgency zones. 

- **Engagement Index**: Strong community consensus is active with an average of **${(targetIssues.reduce((sum, i) => sum + i.upvotes, 0) / targetIssues.length).toFixed(1)} upvotes** per issue.
- **Top Active Category**: Roads and utility repairs compose the bulk of reported grievances.

## 2. Aggregated Budgetary Impact
Based on municipal cost structures, the estimated total financial resources needed to execute the resolution plans for these ${targetIssues.length} reports is:
- **Estimated Capital Outlay:** $3,500 - $5,500 USD
- **Primary Cost Center:** Utility grid restorations and manual sanitation cleaning.

## 3. Action Plan & Department Routing
The active load is distributed as follows:
- **Public Works Administration**: Directing physical paving and heavy hazard barricading.
- **Municipal Grid Services**: Re-wiring streetlighting arrays and replacing sodium fixtures with smart LEDs.

## 4. Issue-by-Issue Breakthrough
${targetIssues.map(issue => `
### • ${issue.title} [Status: **${issue.status}**]
- **Category:** ${issue.category} | **Urgency:** ${issue.urgency}
- **Voter Endorsement:** ${issue.upvotes} Citizens Validated | ${issue.downvotes} Disputed
- **Assigned Force:** ${issue.resolutionPlan?.department || 'Unassigned'}
- **Ascribed Steps:** ${issue.resolutionPlan?.steps?.map((step, idx) => `\n  ${idx + 1}. ${step}`).join('') || 'No steps cataloged.'}
`).join('\n')}

## 5. Community Empowerment Safety Advisory
- **Keep Space clear:** Please refrain from self-repair attempts on electrical poles or water mains.
- **Verify Signage:** Keep kids and pets clear of active digging locations flagged on Pine Street and 4th Avenue.
- **Join Local Cleanup Teams:** Watch for the next community stream cleanup schedule announcement.
`;
    res.json({ reportMarkdown: markdownFallback.trim() });
  }
});


// --- VITE MIDDLEWARE SETUP ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CivicPlatform Server running on port ${PORT}`);
  });
}

startServer();
