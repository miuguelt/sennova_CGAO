import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ErrorBoundary from '../components/common/ErrorBoundary';

function Boom({ shouldThrow }) {
  if (shouldThrow) {
    throw new Error('Fallo controlado de prueba');
  }
  return <div data-testid="contenido-seguro">Todo en orden</div>;
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra la alerta en modo compacto, notifica el error y permite reintentar o ir al inicio', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    const onGoHome = vi.fn();

    const { rerender } = render(
      <ErrorBoundary compact onError={onError} onGoHome={onGoHome}>
        <Boom shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeVisible();
    expect(screen.getByText('Ocurrió un error inesperado')).toBeVisible();
    expect(onError).toHaveBeenCalledTimes(1);

    rerender(
      <ErrorBoundary compact onError={onError} onGoHome={onGoHome}>
        <Boom shouldThrow={false} />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(screen.getByTestId('contenido-seguro')).toBeVisible();

    rerender(
      <ErrorBoundary compact onError={onError} onGoHome={onGoHome}>
        <Boom shouldThrow />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ir al inicio' }));
    expect(onGoHome).toHaveBeenCalledTimes(1);
  });

  it('recarga la ventana cuando no se recibe manejador de inicio', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reload = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload },
    });

    try {
      render(
        <ErrorBoundary>
          <Boom shouldThrow />
        </ErrorBoundary>,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Recargar aplicación' }));
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
