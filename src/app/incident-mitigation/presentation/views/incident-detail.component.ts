import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AppNavigation } from '../../../app-navigation';
import { AppShell } from '../../../shared/layout/app-shell/app-shell';
import { IncidentStore } from '../../application/incident.store';
import { AuthStore } from '../../../identity-access/application/auth.store';
import { MitigationAction } from '../../domain/model/mitigation-action.model';

@Component({
  selector: 'app-incident-detail',
  standalone: true,
  imports: [RouterLink, AppShell, DatePipe, FormsModule],
  template: `<app-shell [navigation]="navigation()" breadcrumb="Operación › Incidencias › Detalle"
    ><div class="page">
      <a routerLink="/incidents" class="back">← Volver al tablero</a>
      @if (store.selectedIncident(); as incident) {
        <header>
          <div>
            <span>INCIDENCIA {{ incident.id }}</span>
            <h1>{{ incident.title }}</h1>
            <p>Medición ambiental asociada: #{{ incident.measurementId }}</p>
          </div>
          <b>{{ incident.status }}</b>
        </header>
        <div class="grid">
          <section>
            <h2>Descripción y seguimiento</h2>
            <p>{{ incident.description }}</p>
            <dl>
              <div>
                <dt>Registrada</dt>
                <dd>{{ incident.createdAt | date: 'dd/MM/yyyy HH:mm' }}</dd>
              </div>
              <div>
                <dt>Última actualización</dt>
                <dd>{{ incident.updatedAt | date: 'dd/MM/yyyy HH:mm' }}</dd>
              </div>
            </dl>
            @if (canWrite()) {
              <div class="action-form">
                <label>
                  Acción de mitigación
                  <input [(ngModel)]="actionDescription" placeholder="Describe la acción a realizar" />
                </label>
                <button [disabled]="savingAction()" (click)="registerAction()">
                  {{ savingAction() ? 'Registrando...' : 'Registrar acción de mitigación' }}
                </button>
                @if (actionMessage()) {
                  <p class="action-message">{{ actionMessage() }}</p>
                }
              </div>
            }
            @if (mitigationActions().length) {
              <div class="action-list">
                <h2>Acciones de mitigación registradas</h2>
                @for (action of mitigationActions(); track action.id) {
                  <article>
                    <p>{{ action.description }}</p>
                    <small>{{ action.createdAt | date: 'dd/MM/yyyy HH:mm' }} · {{ action.completed ? 'Completada' : 'Pendiente' }}</small>
                  </article>
                }
              </div>
            }
          </section>
          <aside>
            <h2>Seguimiento</h2>
            <strong>{{ incident.severity }}</strong>
            <p>Las evidencias y acciones de mitigación se administran en sus módulos respectivos.</p>
            <a routerLink="/documents/evidence">Abrir evidencias</a>
          </aside>
        </div>
      } @else {
        <p>Cargando incidencia...</p>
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
  private readonly auth = inject(AuthStore);
  protected readonly canWrite = computed(() =>
    this.auth.user()?.role?.permissions.some((permission) => permission.code === 'incidents.write'),
  );
  protected actionDescription = '';
  protected readonly savingAction = signal(false);
  protected readonly actionMessage = signal('');
  protected readonly mitigationActions = signal<MitigationAction[]>([]);
  private readonly route = inject(ActivatedRoute);
  ngOnInit(): void {
    this.store.loadIncidentById(this.route.snapshot.paramMap.get('id') ?? '');
  }

  protected registerAction(): void {
    const incident = this.store.selectedIncident();
    const responsibleUserId = this.auth.user()?.id;
    if (!incident || !responsibleUserId || !this.actionDescription.trim()) {
      this.actionMessage.set('Describe la acción de mitigación para registrarla.');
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
          this.actionMessage.set('Acción de mitigación registrada.');
        },
        error: () => {
          this.savingAction.set(false);
          this.actionMessage.set('No se pudo registrar la acción. Inténtalo nuevamente.');
        },
      });
  }
}
