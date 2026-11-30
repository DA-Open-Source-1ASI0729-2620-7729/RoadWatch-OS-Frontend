import { Observable } from 'rxjs';
import { NormativeDocument } from '../domain/model/normative-document';
import { NormativeDocumentVersion } from '../domain/model/normative-document-version';

export interface DownloadedNormativeDocument {
  file: Blob;
  fileName: string;
}

export abstract class NormativeDocumentGateway {
  abstract listNormativeDocuments(): Observable<NormativeDocument[]>;
  abstract createNormativeDocument(projectId: string, name: string): Observable<NormativeDocument>;
  abstract uploadDocumentVersion(
    documentId: string,
    file: File,
    uploadedByUserId: string,
  ): Observable<NormativeDocument>;
  abstract listDocumentVersions(documentId: string): Observable<NormativeDocumentVersion[]>;
  abstract downloadDocumentFile(documentId: string): Observable<DownloadedNormativeDocument>;
}
