import { API_BASE_URL } from '../../shared/config/api.config';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, switchMap } from 'rxjs';
import {
  DownloadedNormativeDocument,
  NormativeDocumentGateway,
} from '../application/normative-document.gateway';
import { NormativeDocument } from '../domain/model/normative-document';
import { NormativeDocumentVersion } from '../domain/model/normative-document-version';
import { DocumentStatus } from '../domain/model/document-status';

interface NormativeDocumentResponse {
  id: number;
  projectId: number;
  name: string;
  status: DocumentStatus;
  currentVersion: number;
  createdAt: string;
  uploadedByUserId?: number;
  uploadedAt?: string;
}

interface NormativeDocumentVersionResponse {
  id: number;
  versionNumber: number;
  fileName: string;
  uploadedByUserId: number;
  uploadedAt: string;
}

interface UserResponse {
  id: number;
  firstName: string;
  lastName: string;
}

@Injectable({ providedIn: 'root' })
export class NormativeDocumentHttpAdapter extends NormativeDocumentGateway {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/normative-documents`;

  listNormativeDocuments(): Observable<NormativeDocument[]> {
    return this.http
      .get<NormativeDocumentResponse[]>(this.apiUrl)
      .pipe(
        map((documents) => documents.map((document) => this.toDocument(document))),
        switchMap((documents) => this.withDocumentUploaderNames(documents)),
      );
  }

  createNormativeDocument(projectId: string, name: string): Observable<NormativeDocument> {
    return this.http
      .post<NormativeDocumentResponse>(this.apiUrl, { projectId: Number(projectId), name })
      .pipe(map((document) => this.toDocument(document)));
  }

  uploadDocumentVersion(
    documentId: string,
    file: File,
    uploadedByUserId: string,
  ): Observable<NormativeDocument> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('uploadedByUserId', uploadedByUserId);

    return this.http
      .post<NormativeDocumentResponse>(`${this.apiUrl}/${documentId}/file`, formData)
      .pipe(
        map((document) => this.toDocument(document)),
        switchMap((document) => this.withDocumentUploaderNames([document])),
        map(([document]) => document),
      );
  }

  listDocumentVersions(documentId: string): Observable<NormativeDocumentVersion[]> {
    return this.http
      .get<NormativeDocumentVersionResponse[]>(`${this.apiUrl}/${documentId}/versions`)
      .pipe(
        map((versions) => versions.map((version) => this.toVersion(version))),
        switchMap((versions) => this.withVersionUploaderNames(versions)),
      );
  }

  downloadDocumentFile(documentId: string): Observable<DownloadedNormativeDocument> {
    return this.http
      .get(`${this.apiUrl}/${documentId}/file`, { observe: 'response', responseType: 'blob' })
      .pipe(
        map((response) => ({
          file: response.body as Blob,
          fileName: this.fileNameFrom(response.headers.get('content-disposition')),
        })),
      );
  }

  private fileNameFrom(contentDisposition: string | null): string {
    const encoded = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    if (encoded) return decodeURIComponent(encoded);

    const quoted = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
    return quoted ?? 'documento';
  }

  private toDocument(response: NormativeDocumentResponse): NormativeDocument {
    return {
      id: String(response.id),
      projectId: String(response.projectId),
      name: response.name,
      status: response.status,
      currentVersion: response.currentVersion,
      createdAt: response.createdAt,
      uploadedByUserId: response.uploadedByUserId ? String(response.uploadedByUserId) : undefined,
      uploadedAt: response.uploadedAt,
    };
  }

  private toVersion(response: NormativeDocumentVersionResponse): NormativeDocumentVersion {
    return {
      id: String(response.id),
      versionNumber: response.versionNumber,
      fileName: response.fileName,
      uploadedByUserId: String(response.uploadedByUserId),
      uploadedAt: response.uploadedAt,
    };
  }

  private withDocumentUploaderNames(documents: NormativeDocument[]): Observable<NormativeDocument[]> {
    return this.loadUserNames(documents.map((document) => document.uploadedByUserId)).pipe(
      map((names) =>
        documents.map((document) => ({
          ...document,
          uploadedByName: document.uploadedByUserId
            ? names.get(document.uploadedByUserId)
            : undefined,
        })),
      ),
    );
  }

  private withVersionUploaderNames(
    versions: NormativeDocumentVersion[],
  ): Observable<NormativeDocumentVersion[]> {
    return this.loadUserNames(versions.map((version) => version.uploadedByUserId)).pipe(
      map((names) =>
        versions.map((version) => ({
          ...version,
          uploadedByName: names.get(version.uploadedByUserId),
        })),
      ),
    );
  }

  private loadUserNames(userIds: Array<string | undefined>): Observable<Map<string, string>> {
    const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
    if (!ids.length) return of(new Map<string, string>());

    return forkJoin(
      ids.map((id) =>
        this.http.get<UserResponse>(`${API_BASE_URL}/users/${id}`).pipe(
          map((user) => [id, `${user.firstName} ${user.lastName}`] as const),
          catchError(() => of([id, `Usuario #${id}`] as const)),
        ),
      ),
    ).pipe(map((users) => new Map(users)));
  }
}
