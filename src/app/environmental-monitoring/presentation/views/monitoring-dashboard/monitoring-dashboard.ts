import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AppNavigation } from '../../../../app-navigation';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { EnvironmentalMonitoringStore } from '../../../application/environmental-monitoring.store';

@Component({
  selector: 'app-monitoring-dashboard',
  imports: [AppShell, RouterLink, TranslatePipe],
  templateUrl: './monitoring-dashboard.html',
  styleUrl: './monitoring-dashboard.css',
})
export class MonitoringDashboard {
  protected readonly navigation = inject(AppNavigation).items;
  protected readonly store = inject(EnvironmentalMonitoringStore);
}
