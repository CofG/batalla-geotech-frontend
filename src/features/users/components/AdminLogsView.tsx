import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, ScrollText } from 'lucide-react';
import { usersService } from '@/services/usersService';
import { PaginationBar } from '@/features/recruitment/components/admin/PaginationBar';

interface LogEntry {
  id: string;
  action: string;
  actor?: string;
  target?: string;
  details?: string;
  createdAt: string;
}

export const AdminLogsView: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
                  <th className="py-3 px-4">Acción</th>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {displayedLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap text-slate-500">
                      {entry.createdAt}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {entry.action}
                    </td>
                    <td className="py-3 px-4">{entry.actor || '—'}</td>
                    <td className="py-3 px-4">{entry.details || entry.target || '—'}</td>
                  </tr>
                ))}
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
    </div>
  );
};
