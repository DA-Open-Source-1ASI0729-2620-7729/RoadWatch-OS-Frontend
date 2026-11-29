import { Injectable, inject, signal } from '@angular/core';
import { IncidentGateway } from '../domain/gateways/incident.gateway';
import { EnvironmentalIncident, IncidentStatus } from '../domain/model/incident.model';
import { MitigationAction } from '../domain/model/mitigation-action.model';
import { Observable } from 'rxjs';

@Injectable()
export class IncidentStore {
  private readonly incidentGateway = inject(IncidentGateway);

  readonly incidents = signal<EnvironmentalIncident[]>([]);
  readonly loading = signal<boolean>(false);
  readonly selectedIncident = signal<EnvironmentalIncident | undefined>(undefined);

  loadIncidents(): void {
    this.loading.set(true);
    this.incidentGateway.getAllIncidents().subscribe({
      next: (data: EnvironmentalIncident[]) => {
        this.incidents.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadIncidentById(id: string): void {
    this.loading.set(true);
    this.incidentGateway.getIncidentById(id).subscribe({
      next: (data: EnvironmentalIncident | undefined) => {
        this.selectedIncident.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  updateStatus(id: string, newStatus: IncidentStatus): void {
    this.incidentGateway.updateIncidentStatus(id, newStatus).subscribe({
      next: (updatedIncident: EnvironmentalIncident) => {
        this.incidents.update((current: EnvironmentalIncident[]) =>
          current.map((inc: EnvironmentalIncident) => (inc.id === id ? updatedIncident : inc)),
        );
        if (this.selectedIncident()?.id === id) {
          this.selectedIncident.set(updatedIncident);
        }
      },
    });
  }

  registerMitigationAction(
    incidentId: string,
    description: string,
    responsibleUserId: string,
  ): Observable<MitigationAction> {
    return this.incidentGateway.registerMitigationAction(incidentId, description, responsibleUserId);
  }
}
