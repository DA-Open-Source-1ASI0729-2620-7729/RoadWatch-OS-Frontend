import { TranslatePipe } from '@ngx-translate/core';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ProjectReport } from '../../../domain/model/project-report';
import { ComplianceStore } from '../../../application/compliance.store';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { AppNavigation } from '../../../../app-navigation';
import { toEnvironmentalKpiViewModels } from '../../models/environmental-kpi-view-model';

@Component({
  selector: 'app-compliance-summary',
  imports: [TranslatePipe, RouterLink, AppShell],
  styleUrl: './compliance-summary.css',
  templateUrl: './compliance-summary.html',
})
export class ComplianceSummary {
  protected readonly navigation = inject(AppNavigation).items;
  protected readonly store = inject(ComplianceStore);
  private readonly router = inject(Router);
  protected readonly selectedFilter = signal<'all' | 'pending' | 'critical'>('all');
  protected readonly notification = signal('');
  protected readonly filteredProjects = computed(() => {
    const filter = this.selectedFilter();
    return this.store.projects().filter((project) => {
      if (filter === 'pending') return project.pendingDocuments > 0;
      if (filter === 'critical') return project.criticalIncidents > 0;
      return true;
    });
  });
  protected readonly kpis = computed(() => this.store.kpis().flatMap(toEnvironmentalKpiViewModels));
  protected readonly statusClass = (project: ProjectReport): string =>
    project.criticalIncidents > 0 ? 'danger' : project.pendingDocuments > 0 ? 'warning' : 'success';
  protected readonly statusLabel = (project: ProjectReport): string =>
    project.criticalIncidents > 0
      ? 'modules.text130'
      : project.pendingDocuments > 0
        ? 'modules.text129'
        : 'modules.text128';
  protected readonly selectFilter = (filter: 'all' | 'pending' | 'critical'): void =>
    this.selectedFilter.set(filter);
  protected readonly review = (project: ProjectReport): void => {
    void this.router.navigate(['/projects', project.projectId]);
  };
}
