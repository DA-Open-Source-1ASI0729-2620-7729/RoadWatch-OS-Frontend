import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AppNavigation } from '../../../app-navigation';
import { AppShell } from '../../../shared/layout/app-shell/app-shell';
import { IncidentStore } from '../../application/incident.store';
import { AuthStore } from '../../../identity-access/application/auth.store';
import { MitigationAction } from '../../domain/model/mitigation-action.model';
import { DocumentEvidenceStore } from '../../../document-evidence/application/document-evidence.store';

@Component({
  selector: 'app-incident-detail',
  standalone: true,
  imports: [TranslatePipe,RouterLink, AppShell, DatePipe, FormsModule],
  template: `<app-shell [navigation]="navigation()" breadcrumb="Operación › Incidencias › Detalle"
    ><div class="page">
      <a routerLink="/incidents" class="back">{{ 'extra.label33' | translate }}</a>
      @if (store.selectedIncident(); as incident) {
        <header>
          <div>
            <span>{{ 'feedback.incidentLabel' | translate }} {{ incident.id }}</span>
            <h1>{{ incident.title }}</h1>
            <p>{{ 'feedback.associatedMeasurement' | translate: { id: incident.measurementId } }}</p>
          </div>
          <b>{{ incident.status | translate }}</b>
        </header>
        <div class="grid">
          <section>
            <h2>{{ 'extra.label34' | translate }}</h2>
            <p>{{ incident.description }}</p>
            <dl>
              <div>
                <dt>{{ 'extra.label35' | translate }}</dt>
                <dd>{{ incident.createdAt | date: 'dd/MM/yyyy HH:mm' }}</dd>
              </div>
              <div>
                <dt>{{ 'extra.label36' | translate }}</dt>
                <dd>{{ incident.updatedAt | date: 'dd/MM/yyyy HH:mm' }}</dd>
              </div>
            </dl>
            @if (canWrite()) {
              <div class="action-form">
                <label>
                  {{ 'extra.label37' | translate }}
                  <input [(ngModel)]="actionDescription" [placeholder]="'pendingI18n.describeAction' | translate" />
                </label>
                <button [disabled]="savingAction()" (click)="registerAction()">
                  {{ (savingAction() ? 'pendingI18n.registering' : 'pendingI18n.registerAction') | translate }}
                </button>
                @if (actionMessage()) {
                  <p class="action-message">{{ actionMessage() | translate }}</p>
                }
              </div>
            }
            @if (mitigationActions().length) {
              <div class="action-list">
                <h2>{{ 'extra.label38' | translate }}</h2>
                @for (action of mitigationActions(); track action.id) {
                  <article>
                    <p>{{ action.description }}</p>
                    <small>{{ action.createdAt | date: 'dd/MM/yyyy HH:mm' }} · {{ (action.completed ? 'pendingI18n.completed' : 'pendingI18n.pending') | translate }}</small>
                  </article>
                }
              </div>
            }
            <div class="evidence-section">
              <h2>{{ 'extra.label39' | translate }}</h2>
              @if (canWrite()) {
                <label class="evidence-upload"
                  ><span class="material-symbols-outlined">attach_file</span>{{ 'extra.label40' | translate }}<input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    (change)="attachEvidence($event)"
                /></label>
              }
              @if (savingEvidence()) {
                <p class="empty-evidence">{{ 'extra.label41' | translate }}</p>
              }
              @if (evidenceMessage()) {
                <p class="action-message">{{ evidenceMessage() | translate }}</p>
              }
              @if (incidentEvidence().length) {
                <ul class="evidence-list">
                  @for (evidence of incidentEvidence(); track evidence.id) {
                    <li>{{ evidence.fileName }} · {{ evidence.uploadedAt | date: 'dd/MM/yyyy HH:mm' }}</li>
                  }
                </ul>
              } @else {
                <p class="empty-evidence">{{ 'extra.label42' | translate }}</p>
              }
            </div>
          </section>
          <aside>
            <h2>{{ 'extra.label43' | translate }}</h2>
            <strong>{{ incident.severity | translate }}</strong>
            <p>{{ 'extra.label44' | translate }}</p>
            <a routerLink="/documents/evidence">{{ 'extra.label45' | translate }}</a>
          </aside>
        </div>
      } @else {
        <p>{{ 'extra.label46' | translate }}</p>
      }
    </div></app-shell
  >`,
  styles: [
    `
      :host {
        display: block;
      }
      .page {
        max-width: 1050px;
      }
      .back,
      a {
        color: #23a277;
        text-decoration: none;
        font-weight: 700;
      }
      header {
        display: flex;
        justify-content: space-between;
        gap: 20px;
        margin: 18px 0;
      }
      header span {
        font-size: 12px;
        color: #64748b;
        font-weight: 700;
      }
      h1,
      h2 {
        color: #1e3844;
      }
      h1 {
        margin: 4px 0;
        font-size: 28px;
      }
      header p,
      aside p {
        color: #64748b;
      }
      header b {
        height: max-content;
        padding: 6px 10px;
        background: #fff4d8;
        color: #9a6700;
        border-radius: 20px;
        font-size: 12px;
      }
      .grid {
        display: grid;
        grid-template-columns: 1.4fr 0.8fr;
        gap: 16px;
      }
      section,
      aside {
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 20px;
      }
      h2 {
        font-size: 18px;
        margin-top: 0;
      }
      section p {
        color: #64748b;
        line-height: 1.5;
      }
      dl div {
        display: flex;
        justify-content: space-between;
        padding: 10px 0;
        border-bottom: 1px solid #e2e8f0;
      }
      dt {
        color: #64748b;
      }
      dd {
        margin: 0;
        color: #1e3844;
        font-weight: 700;
      }
      button {
        margin-top: 17px;
        width: 100%;
        padding: 10px;
        border: 0;
        border-radius: 7px;
        background: #23a277;
        color: #fff;
        font-weight: 700;
      }
      .action-form {
        display: grid;
        gap: 10px;
        margin-top: 17px;
      }
      .action-form label {
        color: #1e3844;
        display: grid;
        font-weight: 700;
        gap: 6px;
      }
      .action-form input {
        border: 1px solid #cbd5e1;
        border-radius: 7px;
        font: inherit;
        padding: 9px;
      }
      .action-form button {
        margin-top: 0;
      }
      .action-message {
        color: #23a277;
        margin: 0;
      }
      .action-list {
        margin-top: 24px;
      }
      .action-list article {
        border-top: 1px solid #e2e8f0;
        padding: 12px 0;
      }
      .action-list article p {
        margin: 0 0 6px;
        color: #1e3844;
      }
      .action-list small {
        color: #64748b;
      }
      .evidence-section {
        margin-top: 24px;
        border-top: 1px solid #e2e8f0;
        padding-top: 18px;
      }
      .evidence-upload {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border-radius: 7px;
        background: #65706f;
        color: #fff;
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
        padding: 9px 12px;
      }
      .evidence-upload input {
        display: none;
      }
      .evidence-upload span {
        font-size: 17px;
      }
      .evidence-list {
        margin: 12px 0 0;
        padding-left: 18px;
        color: #52626a;
        font-size: 12px;
      }
      .evidence-list li + li {
        margin-top: 7px;
      }
      .empty-evidence {
        margin: 12px 0 0;
        color: #64748b;
        font-size: 12px;
      }
      aside strong {
        font-size: 28px;
        color: #1e3844;
        display: block;
      }
      @media (max-width: 700px) {
        .grid {
          grid-template-columns: 1fr;
        }
        header {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class IncidentDetailComponent implements OnInit {
  protected readonly navigation = inject(AppNavigation).items;
  protected readonly store = inject(IncidentStore);
  private readonly evidenceStore = inject(DocumentEvidenceStore);
  private readonly auth = inject(AuthStore);
  private readonly translate = inject(TranslateService);
  protected readonly canWrite = computed(() =>
    this.auth.user()?.role?.permissions.some((permission) => permission.code === 'incidents.write'),
  );
  protected actionDescription = '';
  protected readonly savingAction = signal(false);
  protected readonly actionMessage = signal('');
  protected readonly mitigationActions = signal<MitigationAction[]>([]);
  protected readonly savingEvidence = signal(false);
  protected readonly evidenceMessage = signal('');
  protected readonly incidentEvidence = computed(() => {
    const incidentId = this.store.selectedIncident()?.id;
    return incidentId
      ? this.evidenceStore.evidence().filter((evidence) => evidence.incidentId === incidentId)
      : [];
  });
  private readonly route = inject(ActivatedRoute);
  ngOnInit(): void {
    this.store.loadIncidentById(this.route.snapshot.paramMap.get('id') ?? '');
  }

  protected registerAction(): void {
    const incident = this.store.selectedIncident();
    const responsibleUserId = this.auth.user()?.id;
    if (!incident || !responsibleUserId || !this.actionDescription.trim()) {
      this.actionMessage.set('pendingI18n.actionRequired');
      return;
    }

    this.savingAction.set(true);
    this.actionMessage.set('');
    this.store
      .registerMitigationAction(incident.id, this.actionDescription.trim(), responsibleUserId)
      .subscribe({
        next: (action) => {
          this.mitigationActions.update((actions) => [action, ...actions]);
          this.actionDescription = '';
          this.savingAction.set(false);
          this.actionMessage.set('pendingI18n.actionSaved');
        },
        error: () => {
          this.savingAction.set(false);
          this.actionMessage.set('pendingI18n.actionError');
        },
      });
  }

  protected attachEvidence(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    const incident = this.store.selectedIncident();
    const uploadedByUserId = this.auth.user()?.id;
    if (!file || !incident || !uploadedByUserId || !this.canWrite()) return;

    this.savingEvidence.set(true);
    this.evidenceMessage.set('');
    this.evidenceStore.uploadEvidence(file, uploadedByUserId, incident.id).subscribe({
      next: () => {
        this.savingEvidence.set(false);
        this.evidenceMessage.set(this.translate.instant('feedback.evidenceAttached', { name: file.name }));
      },
      error: () => {
        this.savingEvidence.set(false);
        this.evidenceMessage.set('feedback.evidenceAttachError');
      },
    });
  }
}
