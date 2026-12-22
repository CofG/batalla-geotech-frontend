import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Eye, Loader2, RefreshCw, ScrollText, X } from 'lucide-react';
import { SystemLogEntry, usersService } from '@/services/usersService';
import { PaginationBar } from '@/features/recruitment/components/admin/PaginationBar';

const formatLogDate = (iso: string): string => {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

const getStatusBadge = (
  statusCode?: number
): { label: string; className: string } => {
  if (statusCode === 200) {
    return {
      label: 'OK 200',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (statusCode === 201) {
    return {
      label: 'Creado 201',
      className: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  }
  if (statusCode === 401 || statusCode === 403) {
    return {
      label: `Rechazado ${statusCode}`,
      className: 'bg-red-50 text-[#D60000] border-red-200',
    };
  }
  if (typeof statusCode === 'number') {
    return {
      label: `Estado ${statusCode}`,
      className:
        statusCode >= 400
          ? 'bg-red-50 text-[#D60000] border-red-200'
          : 'bg-slate-100 text-slate-700 border-slate-200',
    };
  }
  return {
    label: 'Registrado',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };
};

const summarizeDetails = (entry: SystemLogEntry): string => {
  const rawText = (entry.details || entry.target || '').trim();
  if (!rawText) return 'Sin detalle adicional';
  if (rawText.startsWith('{') || rawText.startsWith('[')) {
    return 'Registro técnico disponible en detalle';
  }
  return rawText.length > 70 ? `${rawText.slice(0, 67)}...` : rawText;
};

export const AdminLogsView: React.FC = () => {
  const [logs, setLogs] = useState<SystemLogEntry[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<SystemLogEntry | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await usersService.listLogs({
        page: currentPage,
        pageSize,
      });
      setLogs(data.logs);
      setIsServerPaginated(data.isServerPaginated);
      setTotalItems(
        data.isServerPaginated && typeof data.total === 'number'
          ? data.total
          : data.logs.length
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los logs del sistema.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const displayedLogs = useMemo(() => {
    if (isServerPaginated) return logs;
    const start = (currentPage - 1) * pageSize;
    return logs.slice(start, start + pageSize);
  }, [logs, isServerPaginated, currentPage, pageSize]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-[#D60000] flex items-center justify-center shrink-0">
              <ScrollText className="w-5 h-5" />
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Logs del sistema
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Registro de auditoría exclusivo para el rol Administrador TI.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadLogs()}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-[#D60000]" />
          <span className="text-xs font-semibold">Cargando registros...</span>
        </div>
      ) : errorMessage ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-red-900 text-xs sm:text-sm font-semibold">
            <AlertCircle className="w-5 h-5 text-[#D60000] shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadLogs()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-red-800 hover:bg-red-100 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs sm:text-sm text-slate-500">
          No hay registros de actividad disponibles.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Acción</th>
                  <th className="py-3 px-4">Usuario / Rol</th>
                  <th className="py-3 px-4">Entidad</th>
                  <th className="py-3 px-4">Detalle</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {displayedLogs.map((entry) => {
                  const statusBadge = getStatusBadge(entry.statusCode);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td
                        className="py-3 px-4 whitespace-nowrap text-slate-500"
                        title={entry.createdAt}
                      >
                        {formatLogDate(entry.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {entry.action}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">
                          {entry.actor || 'Sistema'}
                        </div>
                        {entry.role && (
                          <div className="text-[11px] text-slate-500">
                            {entry.role}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                        {entry.entity || entry.target || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        {summarizeDetails(entry)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(entry)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver detalle</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            pageSizeOptions={[10, 20, 50]}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      )}

      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Detalle del registro
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedLog.action} · {formatLogDate(selectedLog.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Usuario / Rol
                  </span>
                  <span className="font-semibold text-slate-800">
                    {selectedLog.actor || 'Sistema'}
                    {selectedLog.role ? ` (${selectedLog.role})` : ''}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Estado / Método
                  </span>
                  <span className="font-semibold text-slate-800">
                    {getStatusBadge(selectedLog.statusCode).label}
                    {selectedLog.method ? ` · ${selectedLog.method}` : ''}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Entidad / Ruta
                  </span>
                  <span className="font-semibold text-slate-800 break-all">
                    {selectedLog.entity || selectedLog.path || selectedLog.target || '—'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    IP / Fecha ISO
                  </span>
                  <span className="font-semibold text-slate-800 break-all">
                    {selectedLog.ip || '—'} · {selectedLog.createdAt || '—'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700 block">
                  Payload técnico (JSON)
                </span>
                <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs overflow-x-auto leading-relaxed">
                  {JSON.stringify(selectedLog.raw ?? selectedLog, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
