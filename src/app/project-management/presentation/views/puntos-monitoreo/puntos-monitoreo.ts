import { TranslatePipe } from '@ngx-translate/core';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toMonitoringPointViewModel } from '../../model/project-dashboard.vm';
import { ActivatedRoute } from '@angular/router';
import { AppNavigation } from '../../../../app-navigation';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { ProjectManagementStore } from '../../../application/project-management.store';
import { EnvironmentalMonitoringStore } from '../../../../environmental-monitoring/application/environmental-monitoring.store';
import { AuthStore } from '../../../../identity-access/application/auth.store';

@Component({
  selector: 'app-puntos-monitoreo',
  imports: [TranslatePipe, FormsModule, AppShell],
  template: `<app-shell [navigation]="navigation()" breadcrumb="Proyectos › Puntos de monitoreo"
    ><div class="page">
      <h1>{{ 'extra.label23' | translate }}</h1>
      <p>{{ 'extra.label24' | translate }}</p>
      @if (canWrite()) {
        <section class="create-point">
          <div>
            <h2>{{ 'extra.label25' | translate }}</h2>
            <p>{{ 'extra.label26' | translate }}</p>
          </div>
          <div class="form-grid">
            <label>{{ 'extra.label27' | translate }}<input [(ngModel)]="name" [placeholder]="'feedback.monitoringPointExample' | translate" /></label>
            <label>{{ 'extra.label28' | translate }}<input type="number" step="any" [(ngModel)]="latitude" /></label>
            <label>{{ 'extra.label29' | translate }}<input type="number" step="any" [(ngModel)]="longitude" /></label>
            <label
              >{{ 'extra.label30' | translate }}<select [(ngModel)]="normativeThresholdId">
                <option value="">{{ 'extra.label31' | translate }}</option>
                @for (threshold of environmentalStore.thresholds(); track threshold.id) {
                  <option [value]="threshold.id">
                    {{ 'feedback.thresholdMaximum' | translate: { indicator: threshold.indicatorName, value: threshold.maximumLimit, unit: threshold.unit } }}
                  </option>
                }
              </select></label
            >
          </div>
          @if (message()) {
            <p class="message">{{ message() | translate }}</p>
          }
          <button [disabled]="saving()" (click)="savePoint()">
            {{ (saving() ? 'projectForm.saving' : 'feedback.addMonitoringPoint') | translate }}
          </button>
        </section>
      }
      <section class="points">
        @for (point of points(); track point.id) {
          <article>
            <strong>{{ point.id }} · {{ point.nombre }}</strong
            ><span>{{ point.progresiva }}</span
            ><small>{{ point.descripcion || ('feedback.noDescription' | translate) }}</small>
          </article>
        } @empty {
          <p>{{ 'extra.label32' | translate }}</p>
        }
      </section>
    </div></app-shell
  >`,
  styles: [
    `
      :host {
        display: block;
      }
      .page {
        max-width: 1000px;
      }
      h1 {
        margin: 0;
        color: #1e3844;
      }
      .page > p,
      small {
        color: #64748b;
      }
      .points {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 14px;
        margin-top: 20px;
      }
      article {
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 16px;
      }
      .create-point {
        margin-top: 20px;
        padding: 18px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #fff;
      }
      .create-point h2 {
        margin: 0;
        color: #1e3844;
        font-size: 17px;
      }
      .create-point p {
        color: #64748b;
        font-size: 13px;
      }
      .form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin: 16px 0 12px;
      }
      label {
        display: grid;
        gap: 6px;
        color: #52626a;
        font-size: 12px;
        font-weight: 700;
      }
      input,
      select {
        border: 1px solid #cfd8dc;
        border-radius: 6px;
        padding: 9px;
        color: #1e3844;
      }
      .create-point button {
        border: 0;
        border-radius: 6px;
        background: #23a277;
        color: #fff;
        padding: 9px 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .create-point button:disabled {
        opacity: 0.65;
        cursor: wait;
      }
      .message {
        margin: 0 0 10px;
        color: #167a58 !important;
        font-weight: 700;
      }
      strong,
      span,
      small {
        display: block;
      }
      strong {
        color: #1e3844;
      }
      span {
        color: #23a277;
        margin: 7px 0;
        font-weight: 700;
      }
      @media (max-width: 700px) {
        .points,
        .form-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class PuntosMonitoreo implements OnInit {
  protected readonly navigation = inject(AppNavigation).items;
  protected readonly store = inject(ProjectManagementStore);
  protected readonly environmentalStore = inject(EnvironmentalMonitoringStore);
  private readonly auth = inject(AuthStore);
  protected readonly points = computed(() =>
    this.store.monitoringPoints().map(toMonitoringPointViewModel),
  );
  protected readonly canWrite = computed(() => {
    const roleType = this.auth.user()?.role?.type;
    return roleType === 'ADMIN' || roleType === 'MANAGER' || roleType === 'ENVIRONMENTAL_OFFICER';
  });
  protected name = '';
  protected latitude: number | null = null;
  protected longitude: number | null = null;
  protected normativeThresholdId = '';
  protected readonly saving = signal(false);
  protected readonly message = signal('');
  private readonly route = inject(ActivatedRoute);
  ngOnInit(): void {
    const projectId = this.route.snapshot.paramMap.get('id');
    if (projectId) this.store.loadMonitoringPoints(projectId);
  }
  protected savePoint(): void {
    const projectId = this.route.snapshot.paramMap.get('id');
    if (!projectId || !this.canWrite()) return;
    if (!this.name.trim() || this.latitude === null || this.longitude === null) {
      this.message.set('feedback.monitoringPointRequired');
      return;
    }

    this.saving.set(true);
    this.message.set('');
    this.store
      .createMonitoringPoint(
        projectId,
        this.name.trim(),
        this.latitude,
        this.longitude,
        this.normativeThresholdId || null,
      )
      .subscribe({
        next: () => {
          this.name = '';
          this.latitude = null;
          this.longitude = null;
          this.normativeThresholdId = '';
          this.saving.set(false);
          this.message.set('feedback.monitoringPointSaved');
        },
        error: () => {
          this.saving.set(false);
          this.message.set('feedback.monitoringPointError');
        },
      });
  }
}
