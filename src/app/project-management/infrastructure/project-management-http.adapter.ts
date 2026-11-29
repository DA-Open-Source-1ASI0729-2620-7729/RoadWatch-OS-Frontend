import { API_BASE_URL } from '../../shared/config/api.config';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of, switchMap } from 'rxjs';
import { ProjectManagementGateway } from '../application/project-management.gateway';
import { AuthStore } from '../../identity-access/application/auth.store';
import { MonitoringPoint } from '../domain/model/monitoring-point';
import { Project, ProjectStatus } from '../domain/model/project';

interface ProjectResponse {
  id: number;
  name: string;
  description: string;
  location: string;
  status: ProjectStatus;
  responsibleUserId: number | null;
  createdAt: string;
  updatedAt: string;
}

interface MonitoringPointResponse {
  id: number;
  projectId: number;
  name: string;
  latitude: number;
  longitude: number;
  normativeThresholdId: number | null;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProjectManagementHttpAdapter extends ProjectManagementGateway {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly apiUrl = API_BASE_URL;

  getProjects(): Observable<Project[]> {
    return this.http
      .get<ProjectResponse[]>(`${this.apiUrl}/projects`, { params: { status: 'ACTIVE' } })
      .pipe(map((projects) => projects.map((project) => this.toProject(project))));
  }

  createProject(name: string, description: string, location: string): Observable<Project> {
    return this.http
      .post<ProjectResponse>(`${this.apiUrl}/projects`, { name, description, location })
      .pipe(
        switchMap((project) => {
          const userId = Number(this.auth.user()?.id);
          if (!Number.isInteger(userId) || userId <= 0) return of(project);

          return this.http.put<ProjectResponse>(`${this.apiUrl}/projects/${project.id}/responsible`, {
            userId,
          });
        }),
        map((project) => this.toProject(project)),
      );
  }

  getProjectById(id: string): Observable<Project | undefined> {
    return this.http
      .get<ProjectResponse>(`${this.apiUrl}/projects/${id}`)
      .pipe(map((project) => this.toProject(project)));
  }

  getMonitoringPoints(projectId: string): Observable<MonitoringPoint[]> {
    return this.http
      .get<MonitoringPointResponse[]>(`${this.apiUrl}/projects/${projectId}/monitoring-points`)
      .pipe(map((points) => points.map((point) => this.toMonitoringPoint(point))));
  }

  createMonitoringPoint(
    projectId: string,
    name: string,
    latitude: number,
    longitude: number,
    normativeThresholdId: string | null,
  ): Observable<MonitoringPoint> {
    return this.http
      .post<MonitoringPointResponse>(`${this.apiUrl}/projects/${projectId}/monitoring-points`, {
        name,
        latitude,
        longitude,
        normativeThresholdId: normativeThresholdId ? Number(normativeThresholdId) : null,
      })
      .pipe(map((point) => this.toMonitoringPoint(point)));
  }

  private toProject(response: ProjectResponse): Project {
    return {
      id: String(response.id),
      name: response.name,
      description: response.description,
      location: response.location,
      status: response.status,
      responsibleUserId: response.responsibleUserId ? String(response.responsibleUserId) : null,
      createdAt: response.createdAt,
      updatedAt: response.updatedAt,
    };
  }

  private toMonitoringPoint(response: MonitoringPointResponse): MonitoringPoint {
    return {
      id: String(response.id),
      projectId: String(response.projectId),
      name: response.name,
      latitude: response.latitude,
      longitude: response.longitude,
      normativeThresholdId: response.normativeThresholdId
        ? String(response.normativeThresholdId)
        : null,
      active: response.active,
    };
  }
}
