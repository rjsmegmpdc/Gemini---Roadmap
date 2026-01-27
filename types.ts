
export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'Active' | 'At Risk' | 'Completed' | 'Planned';
  startDate: Date;
  endDate: Date;
  budget: number;
  spent: number;
  tasks: Task[];
  owner: string;
  health: number; // 0-100
  isArchived?: boolean;
  allocations?: ResourceAllocation[];
  workItems?: WorkItem[];
}

export interface Task {
  id: string;
  projectId: string;
  name: string;
  startDate: Date;
  endDate: Date;
  percentComplete: number;
  dependencies?: string[]; // IDs of tasks this depends on
}

export interface Person {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'Project Manager' | 'Developer' | 'Architect' | 'Business Analyst' | 'QA' | 'Governance Lead';
  dailyRate: number;
  availability: number; // 0-100%
  avatarInitials: string;
  department: string;
}

export interface ResourceAllocation {
  personId: string;
  projectId: string;
  percentage: number;
  type: 'CAPEX' | 'OPEX';
  startDate: Date;
  endDate: Date;
}

export type WorkItemType = 'Epic' | 'Feature' | 'User Story' | 'Bug';

export interface WorkItem {
  id: string;
  adoId?: string; // External ID from Azure DevOps
  title: string;
  type: WorkItemType;
  state: 'New' | 'Active' | 'Resolved' | 'Closed';
  assignedTo?: string; // Person ID
  parentId?: string; // For hierarchy
  children?: WorkItem[]; // Recursive for UI convenience
  estimatedEffort?: number; // Hours/Points (Features)
  actualEffort?: number; // Hours (Stories)
}

export enum ViewMode {
  Roadmap = 'ROADMAP',
  Coordinator = 'COORDINATOR',
  Resources = 'RESOURCES',
  Governance = 'GOVERNANCE',
  Reporting = 'REPORTING',
  Settings = 'SETTINGS',
}

export enum ZoomLevel {
  Day = 'Day',
  Week = 'Week',
  Month = 'Month',
  Quarter = 'Quarter',
  Year = 'Year',
}

export interface AIResponse {
  text: string;
  suggestions?: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface AppSettings {
  theme: 'dark' | 'light' | 'system';
  language: string;
  dateFormat: string;
  fiscalYearStart: string;
  defaultZoom: ZoomLevel;
  adoPat: string;
  adoOrg: string;
  gitToken?: string;
  gitRepo?: string;
  gitBranch?: string;
  userName: string;
  email: string;
  autoSave: boolean;
  showArchived: boolean;
}
