import React, { useState } from 'react';
import { JobApplication, DocumentReviewStatus, UploadedDocument } from '@/types/recruitment';
import {
  FileText,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { DocumentPreviewModal } from '@/features/recruitment/components/admin/applications/DocumentPreviewModal';
import { resolveApiUrl } from '@/services/apiClient';

interface ApplicationDocumentsReviewProps {
  application: JobApplication;
  docsToRender: UploadedDocument[];
  onReviewDocument?: (
    appId: string,
    documentId: string,
    status: DocumentReviewStatus,
    comentarioRechazo?: string
  ) => void;
}

export const ApplicationDocumentsReview: React.FC<ApplicationDocumentsReviewProps> = ({
  application,
  docsToRender,
  onReviewDocument,
}) => {
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectionComment, setRejectionComment] = useState('');
  const [rejectionError, setRejectionError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<UploadedDocument | null>(null);

  const startReject = (doc: UploadedDocument) => {
    setRejectingDocId(doc.documentId);
    setRejectionComment(doc.comentarioRechazo || '');
    setRejectionError(null);
  };

  const confirmReject = (documentId: string) => {
    if (!rejectionComment.trim()) {
      setRejectionError('Debes ingresar un comentario explicando el motivo del rechazo.');
      return;
    }
    if (onReviewDocument) {
      onReviewDocument(application.id, documentId, 'Rechazado', rejectionComment.trim());
    }
    setRejectingDocId(null);
    setRejectionComment('');
    setRejectionError(null);
  };

  return (
    <div className="space-y-3.5 min-w-0">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
        Documentos Adjuntos del Postulante ({docsToRender.length})
      </h3>

      {docsToRender.length === 0 ? (
        <p className="text-xs text-slate-500 italic bg-slate-50 p-4 rounded-xl border border-slate-200">
          El postulante no adjuntó archivos.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 min-w-0">
          {docsToRender.map((doc) => {
            const status: DocumentReviewStatus = doc.status || 'Pendiente de revisión';
            const hasFileUrl = Boolean(
              doc.fileUrl &&
                (doc.fileUrl.startsWith('blob:') ||
                  doc.fileUrl.startsWith('http') ||
                  doc.fileUrl.startsWith('/api/') ||
                  doc.fileUrl.startsWith('data:'))
            );
            const downloadUrl =
              hasFileUrl && doc.fileUrl.startsWith('/api/')
                ? `${resolveApiUrl(doc.fileUrl)}?download=1`
                : resolveApiUrl(doc.fileUrl);
            const isRejecting = rejectingDocId === doc.documentId;

            return (
              <div
                key={doc.documentId}
                className={`rounded-xl border p-4 space-y-3.5 min-w-0 transition-all ${
                  status === 'Aprobado'
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : status === 'Rechazado'
                    ? 'bg-red-50/40 border-red-200'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 min-w-0">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <FileText className="w-8 h-8 text-[#D60000] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase text-slate-500 break-words">
                          {doc.documentName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            status === 'Aprobado'
                              ? 'bg-emerald-100 text-emerald-800'
                              : status === 'Rechazado'
                              ? 'bg-red-100 text-[#D60000]'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {status === 'Aprobado' ? (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          ) : status === 'Rechazado' ? (
                            <XCircle className="w-3 h-3 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 shrink-0" />
                          )}
                          <span>{status}</span>
                        </span>

                        {doc.resubmittedAt && status === 'Pendiente de revisión' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-[#D60000] border border-red-200 text-[10px] font-extrabold">
                            <RefreshCw className="w-3 h-3 shrink-0" />
                            <span>Subsanado por el postulante</span>
                          </span>
                        )}
                      </div>

                      <span className="block text-xs font-bold text-slate-900 truncate">
                        {doc.fileName}
                      </span>
                      <span className="text-[10px] text-slate-400 block">{doc.fileSize}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>Ver</span>
                    </button>

                    {hasFileUrl ? (
                      <a
                        href={downloadUrl}
                        download={doc.fileName}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar</span>
                      </a>
                    ) : (
                      <span className="px-2.5 py-1.5 bg-slate-100 text-slate-500 rounded-lg text-[10px] font-bold">
                        Sin archivo disponible
                      </span>
                    )}

                    {onReviewDocument && (
                      <>
                        <button
                          type="button"
                          disabled={status === 'Aprobado'}
                          onClick={() => {
                            if (status === 'Aprobado') return;
                            if (rejectingDocId === doc.documentId) setRejectingDocId(null);
                            onReviewDocument(application.id, doc.documentId, 'Aprobado');
                          }}
                          className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-colors ${
                            status === 'Aprobado'
                              ? 'bg-emerald-600 text-white border-emerald-700 cursor-default opacity-80'
                              : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-300 cursor-pointer'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{status === 'Aprobado' ? 'Aprobado' : 'Aprobar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startReject(doc)}
                          className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                            status === 'Rechazado'
                              ? 'bg-[#D60000] text-white border-red-700'
                              : 'bg-white hover:bg-red-50 text-[#D60000] border-red-300'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Rechazar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {status === 'Rechazado' && doc.comentarioRechazo && !isRejecting && (
                  <div className="bg-white border border-red-200 rounded-lg p-3.5 text-xs text-red-900 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0 mt-0.5" />
                    <div className="min-w-0 space-y-0.5">
                      <span className="font-extrabold block text-[10px] uppercase tracking-wider text-[#D60000]">
                        Motivo de rechazo registrado:
                      </span>
                      <p className="break-words leading-relaxed">{doc.comentarioRechazo}</p>
                    </div>
                  </div>
                )}

                {isRejecting && (
                  <div className="bg-white border border-red-300 rounded-xl p-4 space-y-3">
                    <label className="block text-[11px] font-extrabold text-red-900 uppercase tracking-wider">
                      Motivo del rechazo (Obligatorio) <span className="text-[#D60000]">*</span>
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionComment}
                      onChange={(e) => {
                        setRejectionComment(e.target.value);
                        if (rejectionError) setRejectionError(null);
                      }}
                      placeholder="Indica claramente qué debe corregir o volver a subir el postulante (ej. PDF ilegible, documento incompleto o desactualizado)..."
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                    {rejectionError && (
                      <p className="text-[11px] font-bold text-[#D60000] flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{rejectionError}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingDocId(null);
                          setRejectionError(null);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmReject(doc.documentId)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#D60000] hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Confirmar Rechazo
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <DocumentPreviewModal
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
};
