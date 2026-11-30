import { Observable } from 'rxjs';
import { Evidence } from '../domain/model/evidence';

export abstract class EvidenceGateway {
  abstract listEvidence(): Observable<Evidence[]>;
  abstract uploadEvidence(
    file: File,
    uploadedByUserId: string,
    incidentId?: string,
  ): Observable<Evidence>;
  abstract associateWithIncident(evidenceId: string, incidentId: string): Observable<Evidence>;
  abstract downloadEvidenceFile(evidenceId: string): Observable<Blob>;
}
