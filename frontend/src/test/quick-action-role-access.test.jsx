import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import GlobalSearch from '../components/common/GlobalSearch';

vi.mock('../hooks/useModalStack', () => ({
  useModalStack: () => ({ zIndex: 1000, isTop: true }),
}));

vi.mock('../api/dashboard', () => ({
  DashboardAPI: { globalSearch: vi.fn().mockResolvedValue({ results: [] }) },
}));

describe('Acciones rápidas según el rol (GlobalSearch unificado)', () => {
  it('permite al aprendiz filtrar y abrir sus acciones sin ofrecer creación ni bitácora', () => {
    const onAction = vi.fn();
    const onClose = vi.fn();
    render(
      <GlobalSearch
        isOpen
        currentUser={{ rol: 'aprendiz' }}
        onClose={onClose}
        onNavigate={vi.fn()}
        onAction={onAction}
      />
    );

    expect(screen.getByPlaceholderText('Filtrar accesos rápidos…')).toBeInTheDocument();
    expect(screen.getByText('Ver mis proyectos')).toBeInTheDocument();
    expect(screen.getByText('Ver mi cronograma')).toBeInTheDocument();
    expect(screen.getByText('Explorar retos')).toBeInTheDocument();
    expect(screen.queryByText(/bitácora/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Crear nuevo proyecto')).not.toBeInTheDocument();
    expect(screen.queryByText('Invitar investigador')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Ver mis proyectos'));
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({
      id: 'my-projects',
      module: 'proyectos',
      form: undefined,
    }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('mantiene las acciones completas y búsqueda para investigadores', () => {
    render(
      <GlobalSearch
        isOpen
        currentUser={{ rol: 'investigador' }}
        onClose={vi.fn()}
        onNavigate={vi.fn()}
        onAction={vi.fn()}
      />
    );

    expect(screen.getByPlaceholderText('Buscar o crear… proyectos, personas, acciones')).toBeInTheDocument();
    expect(screen.getByText('Crear nuevo proyecto')).toBeInTheDocument();
    expect(screen.getByText('Registrar resultado')).toBeInTheDocument();
    expect(screen.getByText('Invitar investigador')).toBeInTheDocument();
    expect(screen.queryByText('Ver mis proyectos')).not.toBeInTheDocument();
  });
});
