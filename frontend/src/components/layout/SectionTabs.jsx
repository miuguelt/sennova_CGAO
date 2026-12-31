import React from 'react';
import { FolderOpen, Calendar, Award, Lightbulb, Layers, GraduationCap, Users, Book, FileText } from 'lucide-react';
import ScrollableTabs from '../ui/ScrollableTabs';
import { canAccessModule } from '../../lib/roleAccess';

export const SECTION_GROUPS = [
  {
    id: 'proyectos',
    label: 'Proyectos',
    ariaLabel: 'Secciones de Proyectos',
    modules: ['proyectos', 'mis-proyectos', 'cronograma', 'productos', 'mis-productos', 'retos', 'convocatorias'],
    tabs: [
      { id: 'proyectos', label: 'Proyectos', icon: FolderOpen },
      { id: 'cronograma', label: 'Cronograma', icon: Calendar },
      { id: 'productos', label: 'Resultados', icon: Award },
      { id: 'retos', label: 'Retos', icon: Lightbulb },
      { id: 'convocatorias', label: 'Convocatorias', icon: Calendar },
    ],
  },
  {
    id: 'grupo',
    label: 'Grupo',
    ariaLabel: 'Secciones del Grupo CGAO',
    modules: ['grupos', 'semilleros', 'investigadores', 'aprendices'],
    tabs: [
      { id: 'grupos', label: 'Vista general', icon: Layers },
      { id: 'semilleros', label: 'Directorio de semilleros', icon: GraduationCap },
      { id: 'investigadores', label: 'Investigadores', icon: Users },
      { id: 'aprendices', label: 'Aprendices', icon: GraduationCap },
    ],
  },
  {
    id: 'recursos',
    label: 'Recursos',
    ariaLabel: 'Secciones de Recursos',
    modules: ['repositorio', 'documentos', 'reportes'],
    tabs: [
      { id: 'repositorio', label: 'Documentos', icon: Book },
      { id: 'reportes', label: 'Reportes', icon: FileText },
    ],
  },
];

const ACTIVE_TAB_ALIAS = {
  'mis-proyectos': 'proyectos',
  'mis-productos': 'productos',
  documentos: 'repositorio',
};

export function findSectionGroup(currentView) {
  return SECTION_GROUPS.find((group) => group.modules.includes(currentView)) || null;
}

/**
 * SectionTabs — Subnavegación interna minimalista para los 3 grandes bloques
 * (Proyectos, Grupo y Recursos), filtrada automáticamente por rol.
 */
const SectionTabs = ({ currentView, role, onNavigate }) => {
  const group = findSectionGroup(currentView);
  if (!group) return null;

  const visibleTabs = group.tabs.filter((tab) => canAccessModule(role, tab.id));
  if (visibleTabs.length <= 1) return null;

  const activeTab = ACTIVE_TAB_ALIAS[currentView] || currentView;

  return (
    <div className="mb-5">
      <ScrollableTabs
        tabs={visibleTabs}
        activeTab={activeTab}
        onTabChange={onNavigate}
        variant="clean"
        size="md"
        ariaLabel={group.ariaLabel}
        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      />
    </div>
  );
};

export default SectionTabs;
