export type Role = 'ADMIN' | 'MEMBER';
export type DealStage = 'LEAD' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
}

export interface Workspace {
  id: string;
  name: string;
}

export interface Client {
  id: string;
  name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  industry?: string | null;
  notes?: string | null;
  createdAt: string;
  openDeals?: number;
  wonValue?: number;
}

export interface Deal {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  position: number;
  expectedCloseDate?: string | null;
  closedAt?: string | null;
  client: Pick<Client, 'id' | 'name' | 'company'>;
  owner?: Pick<User, 'id' | 'name'> | null;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  assignee?: Pick<User, 'id' | 'name'> | null;
  client?: Pick<Client, 'id' | 'name' | 'company'> | null;
}

export interface Activity {
  id: string;
  message: string;
  createdAt: string;
  actor?: Pick<User, 'id' | 'name'> | null;
}

export interface DashboardStats {
  pipelineValue: number;
  openDeals: number;
  wonThisMonth: number;
  winRate: number;
  totalClients: number;
  openTasks: number;
  overdueTasks: number;
  byStage: { stage: DealStage; count: number; value: number }[];
  revenueByMonth: { month: string; won: number }[];
  recentActivity: Activity[];
}
