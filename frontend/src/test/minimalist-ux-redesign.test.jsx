import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import SectionTabs from '../components/layout/SectionTabs';
import GlobalSearch from '../components/common/GlobalSearch';
import StatCard from '../components/ui/StatCard';
import ProjectWorkspaceDrawer from '../components/projects/ProjectWorkspaceDrawer';
import { FolderOpen } from 'lucide-react';

vi.mock('../hooks/useModalStack', () => ({
  useModalStack: () => ({ zIndex: 1000, isTop: true }),
}));
vi.mock('../context/UnsavedChangesContext', () => ({
  useUnsavedChangesGuard: () => ({
    registerSession: () => () => {},
    requestLeave: (fn) => fn?.(),
  }),
}));

describe('Minimalist UX redesign components', () => {
  it('renders filtered SectionTabs for Proyectos, Grupo and Recursos and hides on Inicio', () => {
    const onNavigate = vi.fn();
    const { rerender, container } = render(<SectionTabs currentView="dashboard" role="investigador" onNavigate={onNavigate} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<SectionTabs currentView="proyectos" role="investigador" onNavigate={onNavigate} />);
    const tabs = screen.getByRole('tablist', { name: 'Secciones de Proyectos' });
    expect(within(tabs).getByRole('tab', { name: 'Proyectos' })).toHaveAttribute('aria-selected', 'true');
    expect(within(tabs).getByRole('tab', { name: 'Resultados' })).toBeInTheDocument();
    fireEvent.click(within(tabs).getByRole('tab', { name: 'Retos' }));
    expect(onNavigate).toHaveBeenCalledWith('retos');

    rerender(<SectionTabs currentView="repositorio" role="aprendiz" onNavigate={onNavigate} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<SectionTabs currentView="grupos" role="admin" onNavigate={onNavigate} />);
    expect(screen.getByRole('tablist', { name: 'Secciones del Grupo CGAO' })).toBeInTheDocument();
  });

  it('shows and executes unified quick actions inside GlobalSearch palette', () => {
    const onAction = vi.fn();
    const onClose = vi.fn();
    render(
      <GlobalSearch
        isOpen
        currentUser={{ rol: 'admin' }}
        onClose={onClose}
        onNavigate={vi.fn()}
        onAction={onAction}
      />
    );

    expect(screen.getByText('Acciones rápidas')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'nuevo proyecto' } });
    fireEvent.click(screen.getByRole('button', { name: /Crear nuevo proyecto/i }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onAction).toHaveBeenCalledWith({
      id: 'new-project',
      label: 'Crear nuevo proyecto',
      module: 'proyectos',
      form: 'create',
    });
  });

  it('renders minimalist StatCard with optional tooltip and click handler', () => {
    const onClick = vi.fn();
    render(<StatCard label="Proyectos" value={6} icon={FolderOpen} subtitle="Activos" tooltip="Ver proyectos" onClick={onClick} />);
    const card = screen.getByTitle('Ver proyectos');
    expect(card).toHaveTextContent('Proyectos');
    expect(card).toHaveTextContent('6');
    expect(card).toHaveTextContent('Activos');
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders unified ProjectWorkspaceDrawer actions and triggers callbacks', () => {
    const onOpenDiagnostic = vi.fn();
    const onOpenLiquidation = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onClose = vi.fn();
    const project = { id: 'p-1', nombre: 'Sistema de información', codigo_sgps: 'CAP-14', estado: 'En formulación', tipologia: 'Innovación' };

    render(
      <ProjectWorkspaceDrawer
        isOpen
        onClose={onClose}
        project={project}
        activeTab="documentation"
        onTabChange={vi.fn()}
        onOpenDiagnostic={onOpenDiagnostic}
        onOpenLiquidation={onOpenLiquidation}
        canEdit
        onEdit={onEdit}
        onDelete={onDelete}
      >
        <p>Contenido del proyecto</p>
      </ProjectWorkspaceDrawer>
    );

    fireEvent.click(screen.getByRole('button', { name: /Diagnóstico.*Elaboración/i }));
    fireEvent.click(screen.getByRole('button', { name: /Requisitos.*Liquidación/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.click(screen.getByText('Más acciones'));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Proyecto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(onOpenDiagnostic).toHaveBeenCalledWith(project);
    expect(onOpenLiquidation).toHaveBeenCalledWith(project);
    expect(onEdit).toHaveBeenCalledWith(project);
    expect(onDelete).toHaveBeenCalledWith(project);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
