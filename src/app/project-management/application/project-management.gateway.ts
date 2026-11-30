import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MonitoringPoint } from '../domain/model/monitoring-point';
import { Project } from '../domain/model/project';

@Injectable({ providedIn: 'root' })
export abstract class ProjectManagementGateway {
  abstract getProjects(): Observable<Project[]>;
  abstract createProject(name: string, description: string, location: string): Observable<Project>;
  abstract getProjectById(id: string): Observable<Project | undefined>;
  abstract getMonitoringPoints(projectId: string): Observable<MonitoringPoint[]>;
  abstract createMonitoringPoint(
    projectId: string,
    name: string,
    latitude: number,
    longitude: number,
    normativeThresholdId: string | null,
  ): Observable<MonitoringPoint>;
}
