import { EnvironmentalKpi } from '../../domain/model/environmental-kpi';

export interface EnvironmentalKpiViewModel {
  code: string;
  labelKey: string;
  labelParams: Record<string, string | number>;
  value: string;
  detailKey: string;
  detailParams?: Record<string, string | number>;
  icon: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
}

export const toEnvironmentalKpiViewModels = (
  kpi: EnvironmentalKpi,
): EnvironmentalKpiViewModel[] => [
  {
    code: `${kpi.id}-compliance`,
    labelKey: 'feedback.kpiCompliance',
    labelParams: { id: kpi.projectId },
    value: `${kpi.compliancePercentage}%`,
    detailKey: 'feedback.kpiCalculated',
    detailParams: { date: kpi.calculatedAt },
    icon: 'verified_user',
    tone: 'success',
  },
  {
    code: `${kpi.id}-resolution`,
    labelKey: 'feedback.kpiResolution',
    labelParams: { id: kpi.projectId },
    value: `${kpi.averageResolutionTime} h`,
    detailKey: 'feedback.kpiResolutionAverage',
    icon: 'schedule',
    tone: 'neutral',
  },
  {
    code: `${kpi.id}-open-incidents`,
    labelKey: 'feedback.kpiOpenIncidents',
    labelParams: { id: kpi.projectId },
    value: String(kpi.openIncidents),
    detailKey: 'feedback.kpiActiveIncidents',
    icon: 'fact_check',
    tone: 'warning',
  },
  {
    code: `${kpi.id}-critical-incidents`,
    labelKey: 'feedback.kpiCriticalIncidents',
    labelParams: { id: kpi.projectId },
    value: String(kpi.criticalIncidents),
    detailKey: 'feedback.kpiPriorityAttention',
    icon: 'crisis_alert',
    tone: 'danger',
  },
];
