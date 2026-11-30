import { Evidence } from '../../domain/model/evidence';
import { NormativeDocument } from '../../domain/model/normative-document';
import { RequiredDocument } from '../../domain/model/required-document';

export interface EvidenceViewModel {
  id: string;
  incidentId?: string;
  name: string;
  relation: string;
  type: 'Fotografía' | 'Documento';
  author: string;
  date: string;
  status: 'Cargada' | 'En revisión';
}

export interface NormativeDocumentViewModel {
  id: string;
  name: string;
  type: string;
  version: string;
  uploadedBy: string;
  required: boolean;
  status: 'Cargado' | 'Falta';
}

export interface RequiredDocumentViewModel {
  id: string;
  name: string;
  milestone: string;
  type: string;
  status: 'Obligatorio' | 'Opcional';
  dueDate: string;
}

export const toEvidenceViewModel = (evidence: Evidence): EvidenceViewModel => ({
  id: evidence.id,
  incidentId: evidence.incidentId,
  name: evidence.fileName,
  relation: evidence.incidentId ? `Incidencia ${evidence.incidentId}` : 'Sin asociación',
  type: evidence.fileType.startsWith('image/') ? 'Fotografía' : 'Documento',
  author: evidence.uploadedByUserId,
  date: evidence.uploadedAt,
  status: 'Cargada',
});

export const toNormativeDocumentViewModel = (
  document: NormativeDocument,
): NormativeDocumentViewModel => {
  const uploadedAt = document.uploadedAt
    ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(
        new Date(document.uploadedAt),
      )
    : '';

  return {
    id: document.id,
    name: document.name,
    type: 'Documento',
    version: document.currentVersion ? `v${document.currentVersion}` : '—',
    uploadedBy: document.uploadedByName
      ? `${document.uploadedByName}${uploadedAt ? ` · ${uploadedAt}` : ''}`
      : '—',
    required: true,
    status: document.status === 'MISSING' ? 'Falta' : 'Cargado',
  };
};

export const toRequiredDocumentViewModel = (
  document: RequiredDocument,
): RequiredDocumentViewModel => ({
  id: document.id,
  name: document.documentName,
  milestone: document.milestoneName,
  type: 'Documento',
  status: document.mandatory ? 'Obligatorio' : 'Opcional',
  dueDate: document.dueDate ?? 'Sin fecha',
});
