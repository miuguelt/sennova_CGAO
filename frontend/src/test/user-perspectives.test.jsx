import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import Navbar from '../components/layout/Navbar';

vi.mock('@/api/notificaciones', () => ({
  NotificacionesAPI: {
    checkPendientes: vi.fn().mockResolvedValue({ no_leidas: 3 }),
    listar: vi.fn().mockResolvedValue([
      { id: '1', titulo: 'Alerta de Proyecto', prioridad: 'alta', created_at: new Date().toISOString() },
    ]),
    marcarLeida: vi.fn().mockResolvedValue({}),
    marcarTodasLeidas: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('@/api/mensajes', () => ({
  MensajesAPI: {
    getUnreadCount: vi.fn().mockResolvedValue({ no_leidos: 2 }),
  },
}));

describe('Menú minimalista por perspectiva de usuario', () => {
  const onNavigateMock = vi.fn();
  const onLogoutMock = vi.fn();
  const onOpenSearchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. Administrador: ve los 4 enlaces principales y las herramientas de administración en el perfil', async () => {
    const { container } = render(
      <Navbar
        currentUser={{ id: 'usr-admin-1', nombre: 'Sandra Líder', email: 'sandra@sena.edu.co', rol: 'admin' }}
        onNavigate={onNavigateMock}
        onLogout={onLogoutMock}
        onOpenSearch={onOpenSearchMock}
        currentModule="dashboard"
      />
    );
    const header = within(container.querySelector('header'));

    const nav = header.getByRole('navigation', { name: 'Navegación principal' });
    ['Inicio', 'Proyectos', 'Grupo', 'Recursos'].forEach((label) => {
      expect(within(nav).getByRole('button', { name: label })).toBeInTheDocument();
    });

    fireEvent.click(header.getByRole('button', { name: 'Menú de usuario' }));
    await waitFor(() => {
      expect(header.getByText(/Administrador · Líder SENNOVA/i)).toBeInTheDocument();
    });
    expect(header.getByRole('button', { name: /Registro de actividad/i })).toBeInTheDocument();
    expect(header.getByRole('button', { name: /Configuración/i })).toBeInTheDocument();
    expect(header.getByRole('button', { name: /Perfiles de investigadores/i })).toBeInTheDocument();

    fireEvent.click(header.getByRole('button', { name: /Registro de actividad/i }));
    expect(onNavigateMock).toHaveBeenCalledWith('auditoria');
  });

  it('2. Investigador: ve los 4 enlaces principales pero NO administración ni auditoría', async () => {
    const { container } = render(
      <Navbar
        currentUser={{ id: 'usr-inv-1', nombre: 'Elena Investigadora', email: 'elena@sena.edu.co', rol: 'investigador' }}
        onNavigate={onNavigateMock}
        onLogout={onLogoutMock}
        onOpenSearch={onOpenSearchMock}
        currentModule="dashboard"
      />
    );
    const header = within(container.querySelector('header'));

    const nav = header.getByRole('navigation', { name: 'Navegación principal' });
    ['Inicio', 'Proyectos', 'Grupo', 'Recursos'].forEach((label) => {
      expect(within(nav).getByRole('button', { name: label })).toBeInTheDocument();
    });

    fireEvent.click(header.getByRole('button', { name: 'Menú de usuario' }));
    expect(header.getByText('Investigador')).toBeInTheDocument();
    expect(header.queryByText('Administración')).not.toBeInTheDocument();
    expect(header.queryByRole('button', { name: /Registro de actividad/i })).not.toBeInTheDocument();
  });

  it('3. Aprendiz: ve estructura unificada sin opciones administrativas ni búsqueda global', async () => {
    const { container } = render(
      <Navbar
        currentUser={{ id: 'usr-apr-1', nombre: 'Felipe Aprendiz', email: 'felipe@sena.edu.co', rol: 'aprendiz' }}
        onNavigate={onNavigateMock}
        onLogout={onLogoutMock}
        onOpenSearch={onOpenSearchMock}
        currentModule="dashboard"
      />
    );
    const header = within(container.querySelector('header'));

    const nav = header.getByRole('navigation', { name: 'Navegación principal' });
    ['Inicio', 'Proyectos', 'Grupo', 'Recursos'].forEach((label) => {
      expect(within(nav).getByRole('button', { name: label })).toBeInTheDocument();
    });

    expect(header.queryByRole('button', { name: 'Buscar o crear' })).not.toBeInTheDocument();

    fireEvent.click(header.getByRole('button', { name: 'Menú de usuario' }));
    expect(header.getByText('Aprendiz')).toBeInTheDocument();
    expect(header.queryByText('Administración')).not.toBeInTheDocument();

    onNavigateMock.mockClear();
    fireEvent.click(header.getByText('SENNOVA'));
    expect(onNavigateMock).toHaveBeenCalledWith('dashboard');
  });

  it('4. Insignias de Mensajería y Notificaciones cargan y se muestran correctamente', async () => {
    render(
      <Navbar
        currentUser={{ id: 'usr-test-1', nombre: 'Prueba Notif', rol: 'investigador' }}
        onNavigate={onNavigateMock}
        onLogout={onLogoutMock}
        onOpenSearch={onOpenSearchMock}
        currentModule="dashboard"
      />
    );

    await waitFor(() => {
      expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1);
    });
  });
});
