import { Injectable, signal, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ProjectManagementGateway } from './project-management.gateway';
import { MonitoringPoint } from '../domain/model/monitoring-point';
import { Project } from '../domain/model/project';

@Injectable({ providedIn: 'root' })
export class ProjectManagementStore {
  private gateway = inject(ProjectManagementGateway);

  readonly projects = signal<Project[]>([]);
  readonly monitoringPoints = signal<MonitoringPoint[]>([]);
  readonly loading = signal(false);

  loadProjects(): void {
    this.loading.set(true);
    this.gateway.getProjects().subscribe((data) => {
      this.projects.set(data);
      this.loading.set(false);
    });
  }

  createProject(name: string, description: string, location: string): Observable<Project> {
    return this.gateway.createProject(name, description, location).pipe(
      tap((project) => this.projects.update((projects) => [...projects, project])),
    );
  }

  loadMonitoringPoints(projectId: string): void {
    this.loading.set(true);
    this.gateway.getMonitoringPoints(projectId).subscribe((data) => {
      this.monitoringPoints.set(data);
      this.loading.set(false);
    });
  }

  createMonitoringPoint(
    projectId: string,
    name: string,
    latitude: number,
    longitude: number,
    normativeThresholdId: string | null,
  ): Observable<MonitoringPoint> {
    return this.gateway
      .createMonitoringPoint(projectId, name, latitude, longitude, normativeThresholdId)
      .pipe(tap((point) => this.monitoringPoints.update((points) => [...points, point])));
  }

  getProject(id: string) {
    return this.gateway.getProjectById(id);
  }
}
