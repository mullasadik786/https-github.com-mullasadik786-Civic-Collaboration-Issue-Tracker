export type IssueStatus = 'Reporting' | 'Validating' | 'Approved' | 'In Progress' | 'Resolved' | 'Spam';
export type UrgencyLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type UserRole = 'citizen' | 'official' | 'system';

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  role: UserRole;
  imageUrl?: string | null; // Support photo attachments in comments
}

export interface TimelineEvent {
  id: string;
  status: IssueStatus;
  description: string;
  updatedBy: string;
  createdAt: string;
}

export interface ResolutionPlan {
  department: string;
  steps: string[];
  estimatedCost: string;
  estimatedDuration: string;
  aiRecommendation: string;
}

export interface CrowdfundCampaign {
  targetAmount: number;
  raisedAmount: number;
  itemNeeded: string;
  backerCount: number;
  backers: { email: string; name: string; amount: number; pledgeDate: string }[];
}

export interface Contributor {
  id: string;
  name: string;
  email: string;
  points: number;
  reportsCount: number;
  verificationsCount: number;
  badge: 'Bronze Ranger' | 'Silver Guardian' | 'Silver Contributor' | 'Gold Contributor' | 'Local Hero';
  avatarUrl: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  urgency: UrgencyLevel;
  status: IssueStatus;
  latitude: number;
  longitude: number;
  address: string;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
  upvotes: number;
  downvotes: number;
  comments: Comment[];
  timeline: TimelineEvent[];
  resolutionPlan: ResolutionPlan | null;
  imageUrl: string | null;
  resolvedImageUrl: string | null;
  aiConfidence: number; // confidence in categorization or status validation
  ward?: string; // Simulated ward, e.g. "Ward A - Downtown"
  crowdfund?: CrowdfundCampaign | null;
}

export interface CommunityMetrics {
  totalIssues: number;
  resolvedCount: number;
  inProgressCount: number;
  validatingCount: number;
  approvedCount: number;
  urgencyDistribution: { level: UrgencyLevel; count: number }[];
  categoryDistribution: { category: string; count: number }[];
  resolutionTimeAverage: string; // average hours or days
}
