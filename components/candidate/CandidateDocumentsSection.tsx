import React, { useState } from 'react';
import { JobApplication, DocumentReviewStatus, UploadedDocument } from '../../src/types/recruitment';
import { uploadDocumentToStorage } from '../../utils/documentStorage';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Upload,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface CandidateDocumentsSectionProps {
  application: JobApplication;
  onResubmitDocument?: (
    appId: string,
    documentId: string,
    updatedFile: {
      fileName: string;
      fileSize: string;
      fileUrl: string;
      storageProvider?: 'local' | 'google_drive';
    }
  ) => void;
}

export const CandidateDocumentsSection: React.FC<CandidateDocumentsSectionProps> = ({
  application,
  onResubmitDocument,
}) => {
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const isDiscarded = application.status === 'Descartado';

  const docs: UploadedDocument[] = application.candidateProfile.uploadedDocuments?.length
    ? application.candidateProfile.uploadedDocuments
    : [
        application.candidateProfile.cvFileName
          ? {
              documentId: 'legacy-cv',
              documentName: 'Currículum Vitae (CV)',
              fileName: application.candidateProfile.cvFileName,
              fileSize: application.candidateProfile.cvFileSize || 'PDF',
              fileUrl: application.candidateProfile.cvFileUrl || '#',
              status: 'Pendiente de revisión' as DocumentReviewStatus,
            }
          : null,
        application.candidateProfile.academicRecordFileName
          ? {
              documentId: 'legacy-academic',
              documentName: 'Récord Académico / Certificados',
              fileName: application.candidateProfile.academicRecordFileName,
              fileSize: application.candidateProfile.academicRecordSize || 'PDF',
              fileUrl: application.candidateProfile.academicRecordUrl || '#',
              status: 'Pendiente de revisión' as DocumentReviewStatus,
            }
          : null,
      ].filter((d): d is NonNullable<typeof d> => Boolean(d));

  if (docs.length === 0) return null;

  const rejectedCount = docs.filter((d) => d.status === 'Rechazado').length;

  const handleFileChange = async (documentId: string, file: File) => {
    if (!onResubmitDocument || isDiscarded) return;
    setUploadingDocId(documentId);
    try {
      const uploaded = await uploadDocumentToStorage(file);
      onResubmitDocument(application.id, documentId, uploaded);
    } finally {
      setUploadingDocId(null);
    }
  };

  return (
    <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 min-w-0">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2.5 min-w-0">
          <FileText className="w-5 h-5 text-[#D60000] shrink-0" />
          <span className="break-words">Estado de Documentos Enviados</span>
        </h2>
        {rejectedCount > 0 ? (
          <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-red-100 text-[#D60000] border border-red-200 shrink-0">
            {rejectedCount} observado(s) por subsanar
          </span>
        ) : (
          <span className="text-xs font-bold text-slate-500 shrink-0">
            {docs.length} archivo(s) enviado(s)
          </span>
        )}
      </div>

      <div className="space-y-4 min-w-0">
        {docs.map((doc) => {
          const status: DocumentReviewStatus = doc.status || 'Pendiente de revisión';
          const isUploading = uploadingDocId === doc.documentId;

          return (
            <div
              key={doc.documentId}
              className={`p-4 sm:p-5 rounded-xl border space-y-3.5 min-w-0 transition-all ${
                status === 'Aprobado'
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : status === 'Rechazado'
                  ? 'bg-red-50/60 border-red-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 break-words">
                    {doc.documentName}
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 truncate">
                    {doc.fileName} <span className="font-medium text-slate-500">({doc.fileSize})</span>
                  </div>
                  {doc.resubmittedAt && status === 'Pendiente de revisión' && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 pt-0.5">
                      <RefreshCw className="w-3 h-3 text-[#D60000] shrink-0" />
                      <span>Archivo reemplazado — enviado nuevamente a revisión</span>
                    </div>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shrink-0 self-start sm:self-center ${
                    status === 'Aprobado'
                      ? 'bg-emerald-600 text-white'
                      : status === 'Rechazado'
                      ? 'bg-[#D60000] text-white'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}
                >
                  {status === 'Aprobado' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : status === 'Rechazado' ? (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{status}</span>
                </span>
              </div>

              {status === 'Rechazado' && (
                <div className="bg-white border border-red-200 rounded-xl p-4 space-y-3.5 min-w-0">
                  <div className="flex items-start gap-2.5 text-xs text-red-950 min-w-0">
                    <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#D60000]">
                        Comentario del Evaluador / RR. HH.:
                      </span>
                      <p className="break-words font-medium leading-relaxed">
                        {doc.comentarioRechazo || 'El documento fue observado. Por favor vuelve a cargarlo.'}
                      </p>
                    </div>
                  </div>

                  {!isDiscarded && onResubmitDocument && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-red-100">
                      <span className="text-[11px] text-slate-600 font-medium">
                        Adjunta un archivo corregido (PDF, Word o imagen) para enviarlo a revisión:
                      </span>
                      <label
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white shadow-xs transition-colors ${
                          isUploading
                            ? 'bg-slate-400 cursor-wait'
                            : 'bg-[#D60000] hover:bg-red-700 cursor-pointer'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isUploading ? 'Cargando archivo...' : 'Subsanar / Volver a cargar documento'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                          disabled={isUploading}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFileChange(doc.documentId, f);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
