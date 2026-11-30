import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DragDropModule, CdkDragDrop } from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AppNavigation } from '../../../app-navigation';
import { AppShell } from '../../../shared/layout/app-shell/app-shell';
import { IncidentStore } from '../../application/incident.store';
import {
  EnvironmentalIncident,
  IncidentSeverity,
  IncidentStatus,
} from '../../domain/model/incident.model';
import { AuthStore } from '../../../identity-access/application/auth.store';
import { EnvironmentalMonitoringStore } from '../../../environmental-monitoring/application/environmental-monitoring.store';
import { ProjectManagementStore } from '../../../project-management/application/project-management.store';
import { ProjectPortfolioHttpService } from '../../../project-management/infrastructure/project-portfolio-http.service';
import { ProjectDashboardViewModel } from '../../../project-management/presentation/model/project-dashboard.vm';

@Component({
  selector: 'app-incident-kanban',
  standalone: true,
  imports: [CommonModule, DragDropModule, FormsModule, RouterLink, AppShell],
  template: `<app-shell [navigation]="navigation()" breadcrumb="Operación › Incidencias"
    ><div class="page">
      <header>
        <div>
          <h1>Incidencias ambientales</h1>
          <p>Organiza el seguimiento y las acciones de mitigación.</p>
        </div>
        <a routerLink="/incidents/list">Incidencias críticas</a>
      </header>
      @if (projectId()) {
        <p class="scope">
          Mostrando incidencias vinculadas al proyecto seleccionado.
          <button class="clear-filter" (click)="selectProject('')">Ver todas</button>
        </p>
      }
      <section class="filters">
        <label
          >Proyecto<select [ngModel]="projectId() ?? ''" (ngModelChange)="selectProject($event)">
            <option value="">Todos los proyectos</option>
            @for (project of projects(); track project.id) {
              <option [value]="project.id">{{ project.nombre }}</option>
            }
          </select></label
        >
        <label
          >Severidad<select
            [ngModel]="severityFilter()"
            (ngModelChange)="severityFilter.set($event)"
          >
            <option value="ALL">Todas las severidades</option>
            <option value="LOW">Baja</option>
            <option value="MEDIUM">Media</option>
            <option value="HIGH">Alta</option>
            <option value="CRITICAL">Crítica</option>
          </select></label
        >
      </section>
      @if (store.loading()) {
        <p>Cargando incidencias...</p>
      } @else {
        <section class="board" cdkDropListGroup>
          @for (column of columns; track column.status) {
            <article>
              <div class="column-title">
                <h2>{{ column.label }}</h2>
                <span>{{ items(column.status).length }}</span>
              </div>
              <div
                class="drop"
                [id]="column.status"
                cdkDropList
                [cdkDropListDisabled]="!canWrite()"
                [cdkDropListData]="items(column.status)"
                (cdkDropListDropped)="onDrop($event)"
              >
                @for (incident of items(column.status); track incident.id) {
                  <a class="incident" [routerLink]="['/incidents', incident.id]" cdkDrag
                    ><div>
                      <small>{{ incident.id }}</small
                      ><b [class.critical]="incident.severity === 'CRITICAL'">{{
                        incident.severity
                      }}</b>
                    </div>
                    <h3>{{ incident.title }}</h3>
                    <p>Medición asociada: #{{ incident.measurementId }}</p>
                    <footer>
                      <span>Actualizada</span><span>{{ incident.updatedAt | date: 'dd/MM HH:mm' }}</span>
                    </footer></a
                  >
                }
              </div>
            </article>
          }
        </section>
      }
    </div></app-shell
  >`,
  styles: [
    `
      :host {
        display: block;
      }
      .page {
        max-width: 1280px;
      }
      header {
        display: flex;
        justify-content: space-between;
        align-items: start;
      }
      h1,
      h2,
      h3 {
        color: #1e3844;
      }
      h1 {
        margin: 0;
        font-size: 28px;
      }
      header p,
      .scope,
      .incident p,
      footer {
        color: #64748b;
      }
      .scope {
        background: #f6f5ee;
        border-left: 4px solid #64748b;
        padding: 10px 13px;
        font-size: 13px;
      }
      .clear-filter {
        margin-left: 8px;
        border: 0;
        background: transparent;
        color: #187a59;
        cursor: pointer;
        font-weight: 700;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 14px;
      }
      .filters label {
        display: grid;
        gap: 5px;
        color: #52626a;
        font-size: 11px;
        font-weight: 700;
      }
      .filters select {
        min-width: 220px;
        border: 1px solid #d7e0de;
        border-radius: 6px;
        background: #fff;
        color: #40515a;
        padding: 8px 10px;
      }
      .page > a,
      header a {
        background: #23a277;
        color: #fff;
        padding: 10px 14px;
        text-decoration: none;
        border-radius: 8px;
        font-weight: 700;
      }
      .board {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 15px;
        margin-top: 20px;
      }
      article {
        background: #f6f5ee;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 13px;
        min-height: 370px;
      }
      .column-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .column-title h2 {
        font-size: 15px;
        margin: 0;
      }
      .column-title span {
        background: #dfe7e4;
        border-radius: 20px;
        padding: 3px 8px;
        font-size: 12px;
      }
      .drop {
        min-height: 280px;
      }
      .incident {
        display: block;
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 9px;
        padding: 13px;
        margin-top: 10px;
        text-decoration: none;
        cursor: grab;
      }
      .incident > div,
      footer {
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }
      .incident small {
        color: #64748b;
      }
      .incident b {
        font-size: 10px;
        color: #9a6700;
        background: #fff4d8;
        padding: 3px 6px;
        border-radius: 12px;
      }
      .incident b.critical {
        color: #b42318;
        background: #fde8e7;
      }
      .incident h3 {
        font-size: 14px;
        margin: 10px 0 5px;
      }
      .incident p {
        font-size: 12px;
        margin: 0;
      }
      .incident strong {
        color: #1e3844;
        font-size: 13px;
        display: block;
        margin: 8px 0;
      }
      footer {
        font-size: 11px;
        border-top: 1px solid #e2e8f0;
        padding-top: 8px;
      }
      @media (max-width: 900px) {
        .board {
          grid-template-columns: 1fr;
        }
        header {
          flex-direction: column;
          gap: 14px;
        }
      }
    `,
  ],
})
export class IncidentKanbanComponent implements OnInit {
  protected readonly navigation = inject(AppNavigation).items;
  protected readonly store = inject(IncidentStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectStore = inject(ProjectManagementStore);
  private readonly environmentalStore = inject(EnvironmentalMonitoringStore);
  private readonly projectPortfolio = inject(ProjectPortfolioHttpService);
  private readonly auth = inject(AuthStore);
  protected readonly projectId = signal<string | null>(null);
  protected readonly projects = signal<ProjectDashboardViewModel[]>([]);
  protected readonly severityFilter = signal<'ALL' | IncidentSeverity>('ALL');
  protected readonly canWrite = computed(() =>
    this.auth.user()?.role?.permissions.some((permission) => permission.code === 'incidents.write'),
  );
  protected readonly columns = [
    { status: IncidentStatus.OPEN, label: 'Abiertas' },
    { status: IncidentStatus.IN_PROGRESS, label: 'En revisión' },
    { status: IncidentStatus.RESOLVED, label: 'Resueltas' },
  ];
  protected readonly projectMeasurementIds = computed(() => {
    const pointIds = new Set(this.projectStore.monitoringPoints().map((point) => point.id));
    return new Set(
      this.environmentalStore
        .measurements()
        .filter((measurement) => pointIds.has(measurement.monitoringPointId))
        .map((measurement) => measurement.id),
    );
  });
  protected readonly items = (status: IncidentStatus) =>
    this.store.incidents().filter(
      (item) =>
        item.status === status &&
        this.matchesSeverity(item) &&
        (!this.projectId() || this.projectMeasurementIds().has(item.measurementId)),
    );
  ngOnInit(): void {
    const projectId = this.route.snapshot.queryParamMap.get('projectId');
    this.projectId.set(projectId);
    this.store.loadIncidents();
    if (projectId) this.projectStore.loadMonitoringPoints(projectId);
    this.projectPortfolio.load().subscribe((projects) => this.projects.set(projects));
  }
  protected selectProject(projectId: string): void {
    const selectedProjectId = projectId || null;
    this.projectId.set(selectedProjectId);
    if (selectedProjectId) this.projectStore.loadMonitoringPoints(selectedProjectId);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { projectId: selectedProjectId },
    });
  }
  protected readonly matchesSeverity = (incident: EnvironmentalIncident): boolean => {
    const severity = this.severityFilter();
    return severity === 'ALL' || incident.severity === severity;
  }
  protected onDrop(event: CdkDragDrop<EnvironmentalIncident[]>): void {
    if (!this.canWrite()) return;
    if (event.previousContainer !== event.container)
      this.store.updateStatus(
        event.previousContainer.data[event.previousIndex].id,
        event.container.id as IncidentStatus,
      );
  }
}
