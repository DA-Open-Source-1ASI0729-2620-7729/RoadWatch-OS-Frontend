import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { AppNavigation } from '../../../../app-navigation';
import { AuthStore } from '../../../../identity-access/application/auth.store';
import { DocumentEvidenceStore } from '../../../application/document-evidence.store';
import { ProjectPortfolioHttpService } from '../../../../project-management/infrastructure/project-portfolio-http.service';
import { ProjectDashboardViewModel } from '../../../../project-management/presentation/model/project-dashboard.vm';
import { NormativeDocumentVersion } from '../../../domain/model/normative-document-version';
import {
  NormativeDocumentViewModel,
  toNormativeDocumentViewModel,
} from '../../models/document-view-models';

interface MilestoneDocumentViewModel extends NormativeDocumentViewModel {
  projectId: string;
  sourceDocumentId?: string;
}

@Component({
  selector: 'app-normative-documents',
  imports: [TranslatePipe, RouterLink, RouterLinkActive, AppShell],
  styleUrl: './normative-documents.css',
  templateUrl: './normative-documents.html',
})
export class NormativeDocuments implements OnInit {
  protected readonly navigation = inject(AppNavigation).items;
  private readonly store = inject(DocumentEvidenceStore);
  private readonly auth = inject(AuthStore);
  private readonly projectPortfolio = inject(ProjectPortfolioHttpService);
  private readonly translate = inject(TranslateService);
  protected readonly selectedMilestone = signal('');
  protected readonly notification = signal('');
  protected readonly projects = signal<ProjectDashboardViewModel[]>([]);
  protected readonly selectedProjectId = signal('');
  protected readonly activeProjectId = computed(() => {
    const selectedProjectId = this.selectedProjectId();
    if (selectedProjectId) return selectedProjectId;
    return this.store.requiredDocuments()[0]?.projectId ?? '';
  });
  protected readonly pendingCount = computed(
    () =>
      this.documents().filter((document) => document.required && document.status === 'Falta')
        .length,
  );
  protected readonly selectedDocument = signal<MilestoneDocumentViewModel | null>(null);
  protected readonly selectedVersions = signal<NormativeDocumentVersion[]>([]);
  protected readonly milestones = computed(() => {
    const projectId = this.activeProjectId();
    const uploadedDocuments = new Set(
      this.store
        .normativeDocuments()
        .filter((document) => document.projectId === projectId)
        .filter((document) => document.status === 'UPLOADED')
        .map((document) => document.name.toLowerCase()),
    );
    const milestones = new Map<string, { total: number; uploaded: number }>();

    for (const requirement of this.store.requiredDocuments()) {
      if (requirement.projectId !== projectId) continue;
      const current = milestones.get(requirement.milestoneName) ?? { total: 0, uploaded: 0 };
      current.total += 1;
      if (uploadedDocuments.has(requirement.documentName.toLowerCase())) {
        current.uploaded += 1;
      }
      milestones.set(requirement.milestoneName, current);
    }

    return [...milestones.entries()].map(([name, progress]) => ({
      name,
      progress: `${progress.uploaded}/${progress.total} documentos`,
      complete: progress.uploaded === progress.total,
    }));
  });
  protected readonly currentMilestone = computed(() => {
    const selected = this.selectedMilestone();
    return this.milestones().some((milestone) => milestone.name === selected)
      ? selected
      : (this.milestones()[0]?.name ?? 'Sin hitos registrados');
  });
  protected readonly documents = computed<MilestoneDocumentViewModel[]>(() => {
    const milestone = this.currentMilestone();
    const projectId = this.activeProjectId();
    const documents = this.store.normativeDocuments();

    return this.store
      .requiredDocuments()
      .filter(
        (requirement) =>
          requirement.projectId === projectId && requirement.milestoneName === milestone,
      )
      .map((requirement) => {
        const source = documents.find(
          (document) =>
            document.projectId === requirement.projectId &&
            document.name.toLocaleLowerCase() === requirement.documentName.toLocaleLowerCase(),
        );

        if (source) {
          return {
            ...toNormativeDocumentViewModel(source),
            required: requirement.mandatory,
            projectId: requirement.projectId,
            sourceDocumentId: source.id,
          };
        }

        return {
          id: `required-${requirement.id}`,
          name: requirement.documentName,
          type: 'Documento',
          version: '—',
          uploadedBy: '—',
          required: requirement.mandatory,
          status: 'Falta',
          projectId: requirement.projectId,
        };
      });
  });
  protected readonly canWrite = computed(() => {
    const roleType = this.auth.user()?.role?.type;
    return roleType === 'ADMIN' || roleType === 'MANAGER' || roleType === 'ENVIRONMENTAL_OFFICER';
  });
  ngOnInit(): void {
    this.projectPortfolio.load().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        if (!this.selectedProjectId() && projects[0]) {
          this.selectedProjectId.set(projects[0].id);
        }
      },
    });
  }
  protected chooseProject(projectId: string): void {
    this.selectedProjectId.set(projectId);
    this.selectedMilestone.set('');
  }
  protected chooseMilestone(name: string): void {
    this.selectedMilestone.set(name);
  }
  protected uploadMissing(document: MilestoneDocumentViewModel, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    const uploadedByUserId = this.auth.user()?.id;
    if (!file || !uploadedByUserId || !this.canWrite()) return;
    if (document.sourceDocumentId) {
      this.store
        .uploadNormativeDocumentVersion(document.sourceDocumentId, file, uploadedByUserId)
        .subscribe({
        next: () => this.notification.set(this.translate.instant('feedback.documentUploaded', { name: document.name })),
        error: () => this.notification.set(this.translate.instant('feedback.documentUploadError')),
      });
      return;
    }

    this.store
      .uploadRequiredNormativeDocument(document.projectId, document.name, file, uploadedByUserId)
      .subscribe({
        next: () => this.notification.set(this.translate.instant('feedback.documentUploaded', { name: document.name })),
        error: () => this.notification.set(this.translate.instant('feedback.documentRegisterError')),
      });
  }
  protected updateVersion(document: MilestoneDocumentViewModel, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    const uploadedByUserId = this.auth.user()?.id;
    const documentId = document.sourceDocumentId;
    if (!file || !uploadedByUserId || !documentId || !this.canWrite()) return;

    this.store
      .uploadNormativeDocumentVersion(documentId, file, uploadedByUserId)
      .subscribe({
        next: () => {
          this.notification.set(this.translate.instant('feedback.documentUpdated', { name: document.name }));
          if (this.selectedDocument()?.sourceDocumentId === documentId) {
            this.loadVersionHistory(documentId);
          }
        },
        error: () => this.notification.set(this.translate.instant('feedback.documentUpdateError')),
      });
  }
  protected download(document: NormativeDocumentViewModel): void {
    this.store.downloadNormativeDocument(document.id).subscribe({
      next: (download) => {
        this.saveFile(download.file, download.fileName);
        this.notification.set(this.translate.instant('feedback.documentDownloaded', { name: download.fileName }));
      },
      error: () => this.notification.set(this.translate.instant('feedback.documentDownloadError')),
    });
  }
  protected openDocument(document: MilestoneDocumentViewModel): void {
    this.selectedDocument.set(document);
    this.selectedVersions.set([]);
    if (document.sourceDocumentId) {
      this.loadVersionHistory(document.sourceDocumentId);
    }
  }
  protected closeDocument(): void {
    this.selectedDocument.set(null);
    this.selectedVersions.set([]);
  }
  protected closeMilestone(): void {
    this.notification.set(
      this.pendingCount()
        ? this.translate.instant('feedback.milestonePendingDocuments')
        : this.translate.instant('feedback.milestoneReady'),
    );
  }
  private saveFile(file: Blob, fileName: string): void {
    const url = URL.createObjectURL(file);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = fileName;
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 100);
  }
  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(
      new Date(value),
    );
  }
  private loadVersionHistory(documentId: string): void {
    this.store.listNormativeDocumentVersions(documentId).subscribe({
      next: (versions) => this.selectedVersions.set(versions),
      error: () => this.selectedVersions.set([]),
    });
  }
}
