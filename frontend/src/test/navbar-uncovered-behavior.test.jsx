import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Navbar from '../components/layout/Navbar';

vi.mock('@/api/notificaciones', () => ({
  NotificacionesAPI: {
    checkPendientes: vi.fn(),
    listar: vi.fn(),
    marcarLeida: vi.fn(),
    marcarTodasLeidas: vi.fn(),
  },
}));
vi.mock('@/api/mensajes', () => ({ MensajesAPI: { getUnreadCount: vi.fn() } }));

import { NotificacionesAPI } from '@/api/notificaciones';
import { MensajesAPI } from '@/api/mensajes';

const notifications = [
  {
    id: 'notif-1',
    tipo: 'proyecto',
    entidad_tipo: 'proyecto',
    entidad_id: 'project-1',
    titulo: 'Alerta realtime',
    mensaje: 'El proyecto tuvo una actualización',
    prioridad: 'alta',
    leida: false,
    created_at: '2026-09-20T10:00:00Z',
  },
  {
    id: 'notif-2',
    tipo: 'cronograma',
    entidad_tipo: 'entregable',
    entidad_id: 'task-2',
    titulo: 'Hito próximo',
    mensaje: 'Revisa la fecha de entrega',
    prioridad: 'normal',
    leida: false,
    created_at: '2026-09-21T10:00:00Z',
  },
];

const renderNavbar = (props = {}) => render(
  <Navbar
    currentUser={{ id: 'user-1', nombre: 'Camila Rojas', rol: 'admin' }}
    onNavigate={vi.fn()}
    onModuleAction={vi.fn()}
    onLogout={vi.fn()}
    onOpenSearch={vi.fn()}
    currentModule="dashboard"
    {...props}
  />,
);

describe('comportamientos del Navbar minimalista', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    NotificacionesAPI.checkPendientes.mockResolvedValue({ no_leidas: 2 });
    NotificacionesAPI.listar.mockResolvedValue(notifications);
    NotificacionesAPI.marcarLeida.mockResolvedValue({});
    NotificacionesAPI.marcarTodasLeidas.mockResolvedValue({});
    MensajesAPI.getUnreadCount.mockResolvedValue({ no_leidos: 1 });
  });

  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
    vi.useRealTimers();
  });

  it('activa búsqueda unificada, mensajería, perfil y cierre de sesión desde la barra superior', async () => {
    const onNavigate = vi.fn();
    const onOpenSearch = vi.fn();
    const onLogout = vi.fn();
    const { container } = renderNavbar({ onNavigate, onOpenSearch, onLogout });
    const header = within(container.querySelector('header'));
    await waitFor(() => expect(NotificacionesAPI.checkPendientes).toHaveBeenCalled());

    fireEvent.click(header.getByRole('button', { name: 'Buscar o crear' }));
    expect(onOpenSearch).toHaveBeenCalledTimes(1);

    fireEvent.click(header.getByRole('button', { name: 'Mensajes' }));
    expect(onNavigate).toHaveBeenCalledWith('mensajes');

    const profileBtn = header.getByRole('button', { name: 'Menú de usuario' });
    fireEvent.click(profileBtn);
    expect(profileBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(header.getByRole('button', { name: 'Mi perfil' }));
    expect(onNavigate).toHaveBeenCalledWith('perfil');

    fireEvent.click(profileBtn);
    fireEvent.click(header.getByRole('button', { name: 'Cerrar sesión' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('refresca notificaciones por eventos y marca todos los avisos como leídos', async () => {
    const { container } = renderNavbar();
    const header = within(container.querySelector('header'));
    const toggle = header.getByRole('button', { name: 'Notificaciones' });
    fireEvent.click(toggle);
    expect(await header.findByText('Alerta realtime')).toBeVisible();
    expect(NotificacionesAPI.listar).toHaveBeenCalledWith(null, 10);
    const initialCheckCount = NotificacionesAPI.checkPendientes.mock.calls.length;
    const initialMessageCount = MensajesAPI.getUnreadCount.mock.calls.length;
    const initialListCount = NotificacionesAPI.listar.mock.calls.length;

    await act(async () => {
      window.dispatchEvent(new Event('sennova:mensaje_nuevo'));
      window.dispatchEvent(new Event('sennova:notificacion_update'));
    });
    await waitFor(() => {
      expect(NotificacionesAPI.checkPendientes.mock.calls.length).toBeGreaterThan(initialCheckCount);
      expect(MensajesAPI.getUnreadCount.mock.calls.length).toBeGreaterThan(initialMessageCount);
      expect(NotificacionesAPI.listar.mock.calls.length).toBeGreaterThan(initialListCount);
    });

    fireEvent.click(header.getByRole('button', { name: 'Marcar leídas' }));
    await waitFor(() => expect(NotificacionesAPI.marcarTodasLeidas).toHaveBeenCalledTimes(1));
    expect(header.queryByRole('button', { name: 'Marcar leídas' })).not.toBeInTheDocument();
    expect(header.queryByText('2 nuevas')).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(header.queryByText('Alerta realtime')).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(await header.findByText('Alerta realtime')).toBeVisible();
    fireEvent.mouseDown(document.body);
    expect(header.queryByText('Alerta realtime')).not.toBeInTheDocument();
    expect(container.querySelector('header')).toBeInTheDocument();
  });

  it('navega por los 4 enlaces planos de escritorio y abre herramientas de administración en el perfil', async () => {
    const onNavigate = vi.fn();
    const { container } = renderNavbar({ onNavigate });
    const header = within(container.querySelector('header'));

    const nav = header.getByRole('navigation', { name: 'Navegación principal' });
    fireEvent.click(within(nav).getByRole('button', { name: 'Proyectos' }));
    expect(onNavigate).toHaveBeenCalledWith('proyectos');
    fireEvent.click(within(nav).getByRole('button', { name: 'Grupo' }));
    expect(onNavigate).toHaveBeenCalledWith('grupos');
    fireEvent.click(within(nav).getByRole('button', { name: 'Recursos' }));
    expect(onNavigate).toHaveBeenCalledWith('repositorio');

    const profileBtn = header.getByRole('button', { name: 'Menú de usuario' });
    fireEvent.click(profileBtn);
    fireEvent.click(header.getByRole('button', { name: /Registro de actividad/i }));
    expect(onNavigate).toHaveBeenCalledWith('auditoria');
    expect(profileBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(profileBtn);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(profileBtn).toHaveAttribute('aria-expanded', 'false');
  });

  it('refresca contadores cada treinta segundos y permite salir del menú móvil de varias formas', async () => {
    vi.useFakeTimers();
    const onNavigate = vi.fn();
    const { container } = renderNavbar({
      currentUser: { id: 'learner-1', nombre: 'Felipe Aprendiz', rol: 'aprendiz' },
      onNavigate,
    });
    const drawer = container.querySelector('aside');
    const mobileNav = screen.getByRole('navigation', { name: 'Navegación móvil' });
    const more = within(mobileNav).getByRole('button', { name: 'Más' });

    expect(NotificacionesAPI.checkPendientes).toHaveBeenCalledTimes(1);
    expect(MensajesAPI.getUnreadCount).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(NotificacionesAPI.checkPendientes).toHaveBeenCalledTimes(2);
    expect(MensajesAPI.getUnreadCount).toHaveBeenCalledTimes(2);

    fireEvent.click(more);
    expect(drawer.className).toContain('translate-x-0');
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.mouseDown(document.body);
    expect(drawer.className).toContain('-translate-x-full');
    expect(document.body.style.overflow).toBe('');

    fireEvent.click(more);
    fireEvent.click(container.querySelector('div.fixed.inset-0 > div.absolute'));
    expect(drawer.className).toContain('-translate-x-full');
    fireEvent.click(more);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Cerrar menú' }));
    expect(drawer.className).toContain('-translate-x-full');

    fireEvent.click(more);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Semilleros' }));
    expect(onNavigate).toHaveBeenCalledWith('semilleros');
    expect(drawer.className).toContain('-translate-x-full');

    fireEvent.click(within(mobileNav).getByRole('button', { name: /Mensajes/ }));
    expect(onNavigate).toHaveBeenCalledWith('mensajes');
    fireEvent.click(within(mobileNav).getByRole('button', { name: 'Grupo' }));
    expect(onNavigate).toHaveBeenCalledWith('grupos');
  });
});
