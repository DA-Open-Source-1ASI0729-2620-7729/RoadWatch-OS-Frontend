import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { AppNavigation } from '../../../../app-navigation';
import { AuthStore } from '../../../../identity-access/application/auth.store';
import { DocumentEvidenceStore } from '../../../application/document-evidence.store';
import { EvidenceViewModel, toEvidenceViewModel } from '../../models/document-view-models';
import { IncidentGateway } from '../../../../incident-mitigation/domain/gateways/incident.gateway';
import { EnvironmentalIncident } from '../../../../incident-mitigation/domain/model/incident.model';

@Component({
  selector: 'app-evidence-library',
  imports: [TranslatePipe, FormsModule, RouterLink, AppShell],
  styleUrl: './evidence-library.css',
  templateUrl: './evidence-library.html',
})
export class EvidenceLibrary implements OnInit {
  protected readonly navigation = inject(AppNavigation).items;
  private readonly store = inject(DocumentEvidenceStore);
  private readonly auth = inject(AuthStore);
  private readonly incidentGateway = inject(IncidentGateway);
  private readonly translate = inject(TranslateService);
  protected readonly notification = signal('');
  protected readonly evidence = computed(() => this.store.evidence().map(toEvidenceViewModel));
  protected readonly incidents = signal<EnvironmentalIncident[]>([]);
  protected readonly associationDrafts = signal<Record<string, string>>({});
  protected readonly associatedEvidenceCount = computed(
    () => this.evidence().filter((item) => item.incidentId).length,
  );
  protected readonly canWrite = computed(() => {
    const roleType = this.auth.user()?.role?.type;
    return roleType === 'ADMIN' || roleType === 'MANAGER' || roleType === 'ENVIRONMENTAL_OFFICER';
  });

  ngOnInit(): void {
    this.incidentGateway.getAllIncidents().subscribe((incidents) => this.incidents.set(incidents));
  }

  protected upload(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file || !this.canWrite()) return;
    this.store.uploadEvidence(file, this.auth.user()?.id ?? '').subscribe({
      next: () => this.notification.set(this.translate.instant('feedback.evidenceRegistered', { name: file.name })),
      error: () => this.notification.set(this.translate.instant('feedback.evidenceRegisterError')),
    });
  }

  protected selectedIncidentId(item: EvidenceViewModel): string {
    return this.associationDrafts()[item.id] ?? item.incidentId ?? '';
  }

  protected setIncidentAssociation(evidenceId: string, incidentId: string): void {
    this.associationDrafts.update((drafts) => ({ ...drafts, [evidenceId]: incidentId }));
  }

  protected associateWithIncident(item: EvidenceViewModel): void {
    const incidentId = this.selectedIncidentId(item);
    if (!incidentId || !this.canWrite()) return;

    this.store.associateEvidenceWithIncident(item.id, incidentId).subscribe({
      next: () => {
        this.associationDrafts.update((drafts) => ({ ...drafts, [item.id]: incidentId }));
        this.notification.set(this.translate.instant('feedback.evidenceAssociated', { name: item.name, incidentId }));
      },
      error: () => this.notification.set(this.translate.instant('feedback.evidenceAssociationError')),
    });
  }

  protected download(item: EvidenceViewModel): void {
    this.notification.set(this.translate.instant('feedback.evidencePreparingDownload', { name: item.name }));
    this.store.downloadEvidence(item.id).subscribe({
      next: (file) => {
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = item.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 100);
        this.notification.set(this.translate.instant('feedback.evidenceDownloaded', { name: item.name }));
      },
      error: () => this.notification.set(this.translate.instant('feedback.evidenceDownloadError')),
    });
  }
}
