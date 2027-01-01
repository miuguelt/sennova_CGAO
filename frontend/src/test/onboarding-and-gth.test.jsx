import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import OnboardingChecklist, {
  getOnboardingStorageKey,
  resetOnboardingChecklist,
} from '../components/dashboard/OnboardingChecklist';
import { ReportesAPI } from '../api/reportes';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('OnboardingChecklist', () => {
  it('muestra 3 pasos por rol, persiste progreso, se oculta y se reactiva desde perfil', () => {
    const onModuleAction = vi.fn();
    const user = { id: 'u-inv-1', rol: 'investigador' };
    const { rerender } = render(
      <OnboardingChecklist currentUser={user} onModuleAction={onModuleAction} />
    );

    expect(screen.getByText('Primeros pasos en SENNOVA')).toBeInTheDocument();
    expect(screen.getByText('0 de 3 completados (0%). Puedes ocultar esta guía cuando quieras.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Marcar completado: Revisa tus proyectos activos' }));
    expect(screen.getByText('1 de 3 completados (33%). Puedes ocultar esta guía cuando quieras.')).toBeInTheDocument();

    // Desmarcar paso
    fireEvent.click(screen.getByRole('button', { name: 'Marcar pendiente: Revisa tus proyectos activos' }));
    expect(screen.getByText('0 de 3 completados (0%). Puedes ocultar esta guía cuando quieras.')).toBeInTheDocument();

    // Navegar desde el botón Ir ahora
    fireEvent.click(screen.getAllByRole('button', { name: 'Ir ahora' })[0]);
    expect(onModuleAction).toHaveBeenCalledWith({ module: 'proyectos' });

    // Ocultar checklist
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar primeros pasos' }));
    expect(screen.queryByText('Primeros pasos en SENNOVA')).not.toBeInTheDocument();

    // Reactivar helper
    resetOnboardingChecklist(user.id);
    const saved = JSON.parse(localStorage.getItem(getOnboardingStorageKey(user.id)));
    expect(saved).toEqual({ dismissed: false, completed: [] });

    rerender(<OnboardingChecklist key="reset" currentUser={{ id: 'u-apr-1', rol: 'aprendiz' }} onModuleAction={onModuleAction} />);
    expect(screen.getByText('Consulta tu semillero')).toBeInTheDocument();
  });

  it('tolera JSON corrupto y no renderiza para roles sin guía (instructor)', () => {
    localStorage.setItem(getOnboardingStorageKey('u-corrupt'), '{bad json');
    const { container } = render(
      <OnboardingChecklist currentUser={{ id: 'u-corrupt', rol: 'admin' }} onModuleAction={vi.fn()} />
    );
    expect(screen.getByText('Revisa pendientes y vencimientos')).toBeInTheDocument();

    const { container: emptyContainer } = render(
      <OnboardingChecklist currentUser={{ id: 'u-inst', rol: 'instructor' }} onModuleAction={vi.fn()} />
    );
    expect(emptyContainer.firstChild).toBeNull();
    expect(container.firstChild).not.toBeNull();
  });
});

describe('ReportesAPI.descargarGthF074', () => {
  it('envía filtros opcionales, lee el nombre desde Content-Disposition y maneja errores', async () => {
    localStorage.setItem('token', 'tok-test');
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(new Blob(['docx'])),
        headers: { get: () => 'attachment; filename="borrador_GTH-F-074_test_2026_04.docx"' },
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(new Blob(['docx'])),
        headers: { get: () => null },
      })
      .mockResolvedValueOnce({
        ok: false,
        blob: () => Promise.resolve(new Blob([])),
        headers: { get: () => null },
      });
    vi.stubGlobal('fetch', fetchMock);

    const res1 = await ReportesAPI.descargarGthF074({ año: 2026, mes: 4, userId: 'u-42' });
    expect(res1).toEqual({ success: true, filename: 'borrador_GTH-F-074_test_2026_04.docx' });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/reportes/gth-f-074?'),
      expect.objectContaining({ headers: { Authorization: 'Bearer tok-test' } })
    );
    expect(clickSpy).toHaveBeenCalled();

    const res2 = await ReportesAPI.descargarGthF074();
    expect(res2.filename).toBe('borrador_GTH-F-074.docx');

    await waitFor(() => expect(ReportesAPI.descargarGthF074({ año: 2026, mes: 5 })).rejects.toThrow('Error generando el borrador GTH-F-074'));
  });
});
