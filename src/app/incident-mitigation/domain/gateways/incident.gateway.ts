import { Observable } from 'rxjs';
import { EnvironmentalIncident, IncidentStatus } from '../model/incident.model';
import { MitigationAction } from '../model/mitigation-action.model';

export abstract class IncidentGateway {
  abstract getAllIncidents(): Observable<EnvironmentalIncident[]>;

  abstract getIncidentById(id: string): Observable<EnvironmentalIncident | undefined>;

  abstract updateIncidentStatus(
    id: string,
    status: IncidentStatus,
  ): Observable<EnvironmentalIncident>;

  abstract registerMitigationAction(
    incidentId: string,
    description: string,
    responsibleUserId: string,
  ): Observable<MitigationAction>;
}
