export interface MitigationAction {
  id: string;
  incidentId: string;
  description: string;
  responsibleUserId: string | null;
  completed: boolean;
  createdAt: string;
  completedAt: string | null;
}
