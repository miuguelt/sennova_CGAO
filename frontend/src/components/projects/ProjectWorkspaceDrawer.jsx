import React from 'react';
import { Clock3, Edit2, FileText, FolderOpen, ShieldCheck, Sparkles, Trash2, Users } from 'lucide-react';
import Drawer from '../ui/Drawer';
import Button from '../ui/Button';
import StatusBadge from '../ui/StatusBadge';

/**
 * ProjectWorkspaceDrawer — Espacio de trabajo de proyecto unificado.
 * Compartido entre ProyectosModule y GrupoModule para mantener exactamente
 * las mismas pestañas, etiquetas y acciones (incluido Diagnóstico).
 */
const ProjectWorkspaceDrawer = ({
  isOpen,
  onClose,
  project,
  activeTab,
  onTabChange,
  documentationTabId = 'documentation',
  onOpenDiagnostic,
  onOpenLiquidation,
  canEdit = false,
  onEdit,
  onDelete,
  children,
}) => {
  const tabs = [
    { id: documentationTabId, label: 'Documentación', icon: FileText },
    { id: 'summary', label: 'Resumen', icon: FileText },
    { id: 'evidence', label: 'Expediente', icon: FolderOpen },
    { id: 'team', label: 'Equipo', icon: Users },
    { id: 'timeline', label: 'Línea de Tiempo', icon: Clock3 },
  ];

  const subtitleParts = [];
  if (project?.codigo_sgps) subtitleParts.push(`Código institucional (SGPS): ${project.codigo_sgps}`);
  if (project?.tipologia) subtitleParts.push(project.tipologia);

  return (
    <Drawer
      isOpen={isOpen && !!project}
      onClose={onClose}
      protectUnsavedChanges
      size="full"
      allowExpand={false}
      className="project-workspace"
      bodyClassName="project-workspace-body"
      variant="emerald"
      title={<span title={project?.nombre}>{project?.nombre_corto || project?.nombre}</span>}
      subtitle={subtitleParts.length ? subtitleParts.join(' • ') : undefined}
      badge={project && <StatusBadge estado={project.estado || 'Sin estado'} />}
      headerActions={
        project && (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {onOpenDiagnostic && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenDiagnostic(project)}
                className="h-8 px-2.5 sm:px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border-slate-200 flex items-center gap-1.5"
              >
                <Sparkles size={13} className="text-emerald-700" aria-hidden="true" />
                <span className="hidden sm:inline">Diagnóstico</span> Elaboración
              </Button>
            )}
            {onOpenLiquidation && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenLiquidation(project)}
                className="h-8 px-2.5 sm:px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border-slate-200 flex items-center gap-1.5"
              >
                <ShieldCheck size={14} className="text-emerald-700" aria-hidden="true" />
                <span className="hidden sm:inline">Requisitos</span> Liquidación
              </Button>
            )}
            {canEdit && (
              <>
                {onEdit && (
                  <Button
                    variant="sena"
                    size="sm"
                    onClick={() => onEdit(project)}
                    className="h-8 px-3 text-xs font-medium"
                  >
                    <Edit2 size={13} className="mr-1" aria-hidden="true" /> Editar
                  </Button>
                )}
                {onDelete && (
                  <details className="rounded-xl border border-slate-200 bg-white text-slate-700">
                    <summary className="min-h-[42px] cursor-pointer px-3 py-2 text-xs font-medium">Más acciones</summary>
                    <Button variant="ghost" className="text-rose-700" onClick={() => onDelete(project)}>
                      <Trash2 size={14} aria-hidden="true" /> Eliminar Proyecto
                    </Button>
                  </details>
                )}
              </>
            )}
          </div>
        )
      }
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
      footer={
        <div className="project-workspace-footer flex gap-3 w-full justify-end">
          <Button className="justify-center" variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      {children}
    </Drawer>
  );
};

export default ProjectWorkspaceDrawer;
