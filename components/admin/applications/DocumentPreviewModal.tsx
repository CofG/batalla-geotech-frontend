import React, { useEffect } from 'react';
import { UploadedDocument } from '../../../src/types/recruitment';
import { X, Download, FileText, AlertCircle } from 'lucide-react';
import { resolveApiUrl } from '../../../services/apiClient';

interface DocumentPreviewModalProps {
  document: UploadedDocument | null;
  onClose: () => void;
}

function isSafePreviewUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#') return false;
  if (trimmed.startsWith('/api/')) return true;
  if (trimmed.startsWith('blob:')) return true;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return true;
  if (
    trimmed.startsWith('data:application/pdf') ||
    trimmed.startsWith('data:image/')
  ) {
    return true;
  }
  return false;
}

function detectFileKind(doc: UploadedDocument): 'pdf' | 'image' | 'other' {
  const lowerName = (doc.fileName || '').toLowerCase();
  const lowerUrl = (doc.fileUrl || '').toLowerCase();
  if (lowerName.endsWith('.pdf') || lowerUrl.startsWith('data:application/pdf')) {
    return 'pdf';
  }
  if (
    /\.(png|jpe?g|gif|webp)$/.test(lowerName) ||
    lowerUrl.startsWith('data:image/')
  ) {
    return 'image';
  }
  return 'other';
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  document: doc,
  onClose,
}) => {
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  const hasValidUrl = isSafePreviewUrl(doc.fileUrl);
  const kind = detectFileKind(doc);
  const previewUrl = hasValidUrl ? resolveApiUrl(doc.fileUrl) : doc.fileUrl;
  const downloadUrl =
    hasValidUrl && doc.fileUrl.startsWith('/api/')
      ? `${previewUrl}?download=1`
      : previewUrl;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${doc.fileName}`}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-5 sm:px-6 py-4 bg-[#f7f7f7] border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-red-50 text-[#D60000] border border-red-200 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {doc.documentName}
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                {doc.fileName}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasValidUrl && (
              <a
                href={downloadUrl}
                download={doc.fileName}
                className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Descargar</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
              aria-label="Cerrar vista previa"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewer Area */}
        <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 flex items-center justify-center min-h-[320px]">
          {!hasValidUrl ? (
            <div className="max-w-md bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3 shadow-xs">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
              <h4 className="text-sm font-extrabold text-slate-900">
                Archivo sin vista previa disponible
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Este documento corresponde a un registro de ejemplo sin contenido real adjunto. Cuando el postulante cargue un PDF o imagen, podrás visualizarlo aquí directamente.
              </p>
            </div>
          ) : kind === 'image' ? (
            <img
              src={previewUrl}
              alt={doc.fileName}
              className="max-w-full max-h-[70vh] object-contain rounded-xl shadow-md bg-white"
            />
          ) : kind === 'pdf' ? (
            <iframe
              src={previewUrl}
              title={doc.fileName}
              className="w-full h-[70vh] rounded-xl border border-slate-300 bg-white shadow-sm"
            />
          ) : (
            <div className="max-w-md bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4 shadow-xs">
              <FileText className="w-9 h-9 text-[#D60000] mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-slate-900">
                  Formato no compatible con vista previa integrada
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  La vista previa directa está disponible para archivos PDF e imágenes. Puedes descargar este archivo para abrirlo en tu equipo.
                </p>
              </div>
              <a
                href={downloadUrl}
                download={doc.fileName}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-xs font-bold shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Descargar {doc.fileName}</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
