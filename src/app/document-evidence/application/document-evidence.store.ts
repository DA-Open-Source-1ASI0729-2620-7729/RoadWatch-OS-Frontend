import { inject, Injectable, signal } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { Evidence } from '../domain/model/evidence';
import { NormativeDocument } from '../domain/model/normative-document';
import { NormativeDocumentVersion } from '../domain/model/normative-document-version';
import { RequiredDocument } from '../domain/model/required-document';
import { EvidenceGateway } from './evidence.gateway';
import {
  DownloadedNormativeDocument,
  NormativeDocumentGateway,
} from './normative-document.gateway';
import { RequiredDocumentGateway } from './required-document.gateway';

@Injectable({ providedIn: 'root' })
export class DocumentEvidenceStore {
  private readonly evidenceGateway = inject(EvidenceGateway);
  private readonly normativeDocumentGateway = inject(NormativeDocumentGateway);
  private readonly requiredDocumentGateway = inject(RequiredDocumentGateway);
  readonly evidence = signal<Evidence[]>([]);
  readonly normativeDocuments = signal<NormativeDocument[]>([]);
  readonly requiredDocuments = signal<RequiredDocument[]>([]);

  constructor() {
    this.evidenceGateway.listEvidence().subscribe((items) => this.evidence.set(items));
    this.normativeDocumentGateway
      .listNormativeDocuments()
      .subscribe((items) => this.normativeDocuments.set(items));
    this.requiredDocumentGateway
      .listRequiredDocuments()
      .subscribe((items) => this.requiredDocuments.set(items));
  }

  uploadEvidence(file: File, uploadedByUserId: string, incidentId?: string): Observable<Evidence> {
    return this.evidenceGateway
      .uploadEvidence(file, uploadedByUserId, incidentId)
      .pipe(tap((item) => this.evidence.update((items) => [item, ...items])));
  }

  associateEvidenceWithIncident(evidenceId: string, incidentId: string): Observable<Evidence> {
    return this.evidenceGateway
      .associateWithIncident(evidenceId, incidentId)
      .pipe(
        tap((evidence) =>
          this.evidence.update((items) =>
            items.map((current) => (current.id === evidence.id ? evidence : current)),
          ),
        ),
      );
  }

  downloadEvidence(evidenceId: string): Observable<Blob> {
    return this.evidenceGateway.downloadEvidenceFile(evidenceId);
  }

  createNormativeDocument(
    projectId: string,
    file: File,
    uploadedByUserId: string,
  ): Observable<NormativeDocument> {
    return this.normativeDocumentGateway
      .createNormativeDocument(projectId, file.name)
      .pipe(
        switchMap((document) =>
          this.normativeDocumentGateway.uploadDocumentVersion(document.id, file, uploadedByUserId),
        ),
        tap((document) => this.normativeDocuments.update((items) => [document, ...items])),
      );
  }

  uploadRequiredNormativeDocument(
    projectId: string,
    documentName: string,
    file: File,
    uploadedByUserId: string,
  ): Observable<NormativeDocument> {
    return this.normativeDocumentGateway
      .createNormativeDocument(projectId, documentName)
      .pipe(
        switchMap((document) =>
          this.normativeDocumentGateway.uploadDocumentVersion(document.id, file, uploadedByUserId),
        ),
        tap((document) => this.normativeDocuments.update((items) => [document, ...items])),
      );
  }

  uploadNormativeDocumentVersion(
    documentId: string,
    file: File,
    uploadedByUserId: string,
  ): Observable<NormativeDocument> {
    return this.normativeDocumentGateway
      .uploadDocumentVersion(documentId, file, uploadedByUserId)
      .pipe(
        tap((document) =>
          this.normativeDocuments.update((items) =>
            items.map((current) => (current.id === document.id ? document : current)),
          ),
        ),
      );
  }

  downloadNormativeDocument(documentId: string): Observable<DownloadedNormativeDocument> {
    return this.normativeDocumentGateway.downloadDocumentFile(documentId);
  }

  listNormativeDocumentVersions(documentId: string): Observable<NormativeDocumentVersion[]> {
    return this.normativeDocumentGateway.listDocumentVersions(documentId);
  }

  createRequiredDocument(
    projectId: string,
    milestoneName: string,
    documentName: string,
    mandatory: boolean,
    dueDate: string | null,
  ): Observable<RequiredDocument> {
    return this.requiredDocumentGateway
      .createRequiredDocument(projectId, milestoneName, documentName, mandatory, dueDate)
      .pipe(tap((document) => this.requiredDocuments.update((items) => [document, ...items])));
  }
}
