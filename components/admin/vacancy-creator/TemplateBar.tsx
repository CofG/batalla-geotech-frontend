import React from 'react';
import { VacancyTemplate } from '../../../src/types/recruitment';
import { FolderOpen, Trash2, BookmarkPlus, Save, RefreshCw, X } from 'lucide-react';

interface TemplateBarProps {
  templates: VacancyTemplate[];
  selectedTemplateId: string;
  onSelectTemplate: (templateId: string) => void;
  onDeleteTemplate?: (templateId: string) => void;
  onUpdateExistingTemplate?: () => void;
  title: string;
  isSavingTemplate: boolean;
  templateNameInput: string;
  onStartSaveTemplate: () => void;
  onCancelSaveTemplate: () => void;
  onTemplateNameChange: (value: string) => void;
  onConfirmSaveTemplate: () => void;
}

export const TemplateBar: React.FC<TemplateBarProps> = ({
  templates,
  selectedTemplateId,
  onSelectTemplate,
  onDeleteTemplate,
  onUpdateExistingTemplate,
  isSavingTemplate,
  templateNameInput,
  onStartSaveTemplate,
  onCancelSaveTemplate,
  onTemplateNameChange,
  onConfirmSaveTemplate,
}) => {
  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  return (
    <div className="mt-6 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-2 whitespace-nowrap shrink-0">
          <FolderOpen className="w-4 h-4 text-[#D60000] shrink-0" />
          <span>Cargar desde Plantilla:</span>
        </label>
        <div className="flex items-center gap-2.5 flex-1 max-w-md min-w-0">
          <select
            value={selectedTemplateId}
            onChange={(e) => onSelectTemplate(e.target.value)}
            className="w-full min-w-0 truncate px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-red-500 cursor-pointer"
          >
            <option value="">-- Seleccionar una plantilla ({templates.length}) --</option>
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
          </select>

          {selectedTemplateId && onDeleteTemplate && (
            <button
              type="button"
              onClick={() => onDeleteTemplate(selectedTemplateId)}
              className="p-2.5 rounded-xl bg-white border border-slate-300 text-slate-400 hover:text-[#D60000] hover:border-red-300 transition-colors cursor-pointer shrink-0"
              title="Eliminar plantilla seleccionada"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Save / Update Template Actions */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
        {!isSavingTemplate ? (
          <>
            {selectedTemplate && onUpdateExistingTemplate && (
              <button
                type="button"
                onClick={onUpdateExistingTemplate}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white hover:bg-red-50 text-[#D60000] border border-red-200 flex items-center gap-2 transition-colors cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                title={`Actualizar plantilla "${selectedTemplate.name}" con los textos y criterios editados`}
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>Actualizar plantilla existente</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStartSaveTemplate}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-2 transition-colors cursor-pointer shadow-sm whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-4 h-4 text-red-300 shrink-0" />
              <span>Guardar como nueva plantilla</span>
            </button>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-300 shadow-sm w-full sm:w-auto min-w-0">
            <input
              type="text"
              value={templateNameInput}
              onChange={(e) => onTemplateNameChange(e.target.value)}
              placeholder="Nombre de la nueva plantilla..."
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 flex-1 sm:min-w-[200px] min-w-0"
            />
            <button
              type="button"
              onClick={onConfirmSaveTemplate}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
            <button
              type="button"
              onClick={onCancelSaveTemplate}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              title="Cancelar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
