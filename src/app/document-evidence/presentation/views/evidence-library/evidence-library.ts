import { Component, computed, inject, signal } from '@angular/core';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { AppNavigation } from '../../../../app-navigation';
import { AuthStore } from '../../../../identity-access/application/auth.store';
import { DocumentEvidenceStore } from '../../../application/document-evidence.store';
import { EvidenceViewModel, toEvidenceViewModel } from '../../models/document-view-models';

@Component({
  selector: 'app-evidence-library',
  imports: [AppShell],
  styleUrl: './evidence-library.css',
  templateUrl: './evidence-library.html',
})
export class EvidenceLibrary {
  protected readonly navigation = inject(AppNavigation).items;
  private readonly store = inject(DocumentEvidenceStore);
  private readonly auth = inject(AuthStore);
  protected readonly notification = signal('');
  protected readonly evidence = computed(() => this.store.evidence().map(toEvidenceViewModel));
  protected readonly canWrite = computed(() => {
    const roleType = this.auth.user()?.role?.type;
    return roleType === 'ADMIN' || roleType === 'MANAGER' || roleType === 'ENVIRONMENTAL_OFFICER';
  });

  protected upload(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file || !this.canWrite()) return;
    this.store.uploadEvidence(file, this.auth.user()?.id ?? '');
    this.notification.set(`Evidencia “${file.name}” registrada para revisión.`);
  }

  protected download(item: EvidenceViewModel): void {
    this.notification.set(`Preparando la descarga de ${item.name}.`);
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
        this.notification.set(`${item.name} fue descargado correctamente.`);
      },
      error: () => this.notification.set('No se pudo descargar la evidencia.'),
    });
  }
}
