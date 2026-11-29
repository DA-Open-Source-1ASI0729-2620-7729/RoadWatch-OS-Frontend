import { API_BASE_URL } from '../../shared/config/api.config';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { AuthStore } from '../../identity-access/application/auth.store';
import { IncidentGateway } from '../domain/gateways/incident.gateway';
import {
  EnvironmentalIncident,
  IncidentSeverity,
  IncidentStatus,
} from '../domain/model/incident.model';
import { MitigationAction } from '../domain/model/mitigation-action.model';

interface EnvironmentalIncidentResponse {
  id: number;
  measurementId: number;
  title: string;
  description: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  createdAt: string;
  updatedAt: string;
}

interface MitigationActionResponse {
  id: number;
  incidentId: number;
  description: string;
  responsibleUserId: number | null;
  completed: boolean;
  createdAt: string;
  completedAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class IncidentHttpAdapter extends IncidentGateway {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly apiUrl = `${API_BASE_URL}/incidents`;

  getAllIncidents(): Observable<EnvironmentalIncident[]> {
    return this.http
      .get<EnvironmentalIncidentResponse[]>(this.apiUrl)
      .pipe(map((incidents) => incidents.map((incident) => this.toIncident(incident))));
  }

  getIncidentById(id: string): Observable<EnvironmentalIncident | undefined> {
    return this.http
      .get<EnvironmentalIncidentResponse>(`${this.apiUrl}/${id}`)
      .pipe(map((incident) => this.toIncident(incident)));
  }

  updateIncidentStatus(id: string, status: IncidentStatus): Observable<EnvironmentalIncident> {
    const changedByUserId = Number(this.auth.user()?.id);
    if (!Number.isInteger(changedByUserId) || changedByUserId <= 0)
      return throwError(() => new Error('Se requiere una sesión válida para actualizar la incidencia.'));

    return this.http
      .patch<EnvironmentalIncidentResponse>(`${this.apiUrl}/${id}/status`, {
        status,
        changedByUserId,
      })
      .pipe(map((incident) => this.toIncident(incident)));
  }

  registerMitigationAction(
    incidentId: string,
    description: string,
    responsibleUserId: string,
  ): Observable<MitigationAction> {
    return this.http
      .post<MitigationActionResponse>(`${this.apiUrl}/${incidentId}/mitigation-actions`, {
        description,
        responsibleUserId: Number(responsibleUserId),
      })
      .pipe(map((action) => this.toMitigationAction(action)));
  }

  private toIncident(response: EnvironmentalIncidentResponse): EnvironmentalIncident {
    return {
      id: String(response.id),
      measurementId: String(response.measurementId),
      title: response.title,
      description: response.description,
      status: response.status,
      severity: response.severity,
      createdAt: new Date(response.createdAt),
      updatedAt: new Date(response.updatedAt),
    };
  }

  private toMitigationAction(response: MitigationActionResponse): MitigationAction {
    return {
      id: String(response.id),
      incidentId: String(response.incidentId),
      description: response.description,
      responsibleUserId: response.responsibleUserId ? String(response.responsibleUserId) : null,
      completed: response.completed,
      createdAt: response.createdAt,
      completedAt: response.completedAt,
    };
  }
}
