import { TranslatePipe } from '@ngx-translate/core';
import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppNavigation } from '../../../app-navigation';
import { AppShell } from '../../../shared/layout/app-shell/app-shell';
import { IncidentStore } from '../../application/incident.store';

@Component({
  selector: 'app-incident-list',
  standalone: true,
  imports: [TranslatePipe, RouterLink, AppShell],
  template: `<app-shell
    [navigation]="navigation()"
    breadcrumb="Fiscalización › Incidencias críticas"
    ><div class="page">
      <h1>{{ 'modules.text49' | translate }}</h1>
      <p>{{ 'feedback.criticalIncidentsDescription' | translate }}</p>
      <section>
        <table>
          <thead>
            <tr>
              <th>{{ 'feedback.code' | translate }}</th>
              <th>{{ 'feedback.measurement' | translate }}</th>
              <th>{{ 'modules.text20' | translate }}</th>
              <th>{{ 'modules.text26' | translate }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (item of critical(); track item.id) {
              <tr>
                <td>
                  <strong>{{ item.id }}</strong>
                </td>
                <td>#{{ item.measurementId }}</td>
                <td>{{ item.severity | translate }}</td>
                <td>
                  <span>{{ item.status | translate }}</span>
                </td>
                <td><a [routerLink]="['/incidents', item.id]">{{ 'modules.text16' | translate }}</a></td>
              </tr>
            } @empty {
              <tr>
              <td colspan="5">{{ 'feedback.noCriticalIncidents' | translate }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    </div></app-shell
  >`,
  styles: [
    `
      :host {
        display: block;
      }
      .page {
        max-width: 1180px;
      }
      h1 {
        margin: 0;
        color: #1e3844;
        font-size: 28px;
      }
      .page > p {
        color: #64748b;
      }
      section {
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        overflow: auto;
        margin-top: 20px;
      }
      table {
        width: 100%;
        min-width: 760px;
        border-collapse: collapse;
      }
      th,
      td {
        text-align: left;
        padding: 13px;
        border-bottom: 1px solid #e2e8f0;
        font-size: 13px;
      }
      th {
        font-size: 11px;
        color: #64748b;
      }
      td {
        color: #1e3844;
      }
      span {
        font-size: 11px;
        padding: 4px 8px;
        background: #fde8e7;
        color: #b42318;
        border-radius: 15px;
        font-weight: 700;
      }
      a {
        color: #23a277;
        font-weight: 700;
        text-decoration: none;
      }
    `,
  ],
})
export class IncidentListComponent implements OnInit {
  protected readonly navigation = inject(AppNavigation).items;
  protected readonly store = inject(IncidentStore);
  protected readonly critical = computed(() =>
    this.store
      .incidents()
      .filter((item) => item.severity === 'CRITICAL' || item.severity === 'HIGH'),
  );
  ngOnInit(): void {
    this.store.loadIncidents();
  }
}
