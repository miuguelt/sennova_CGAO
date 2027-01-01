import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LoginScreen from '../components/auth/LoginScreen';

vi.mock('../api/auth', () => ({
  AuthAPI: {
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
}));

import { AuthAPI } from '../api/auth';

describe('LoginScreen, accesos rápidos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('carga las credenciales de desarrollo y alterna la visibilidad de la contraseña', () => {
    render(<LoginScreen onLogin={vi.fn()} onRegister={vi.fn()} apiError="Error de autenticación" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Error de autenticación');
    expect(screen.getByText(/datos preparados para aprender/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Admin Sistema/i }));
    expect(screen.getByPlaceholderText('nombre@sena.edu.co')).toHaveValue('admin@sena.edu.co');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const password = screen.getByPlaceholderText('••••••••');
    expect(password).toHaveValue('123456');
    expect(password).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(screen.getByPlaceholderText('••••••••')).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(screen.getByPlaceholderText('••••••••')).toHaveAttribute('type', 'password');
  });

  it('muestra el error de autenticación recibido desde el servidor', () => {
    render(
      <LoginScreen
        onLogin={vi.fn()}
        onRegister={vi.fn()}
        apiError="Servicio de autenticación no disponible"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Servicio de autenticación no disponible');
  });

  it('permite solicitar recuperación y restablecer la contraseña con código', async () => {
    AuthAPI.forgotPassword.mockResolvedValueOnce({ message: 'Instrucciones enviadas.' });
    AuthAPI.resetPassword.mockResolvedValueOnce({ message: 'ok' });

    render(<LoginScreen onLogin={vi.fn()} onRegister={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '¿Olvidaste tu contraseña?' }));
    expect(screen.getByRole('heading', { name: 'Recuperar contraseña' })).toBeVisible();

    const emailInput = screen.getByPlaceholderText('nombre@sena.edu.co');
    fireEvent.change(emailInput, { target: { value: 'usuario@sena.edu.co' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar instrucciones' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Instrucciones enviadas.');
    expect(AuthAPI.forgotPassword).toHaveBeenCalledWith('usuario@sena.edu.co');

    fireEvent.click(screen.getByRole('button', { name: 'Ya tengo un código de recuperación' }));
    expect(screen.getByRole('heading', { name: 'Restablecer contraseña' })).toBeVisible();
    fireEvent.change(screen.getByLabelText(/Código de recuperación/), { target: { value: 'tok-1234567890' } });
    fireEvent.change(screen.getByLabelText(/^Nueva contraseña/), { target: { value: 'abc' } });
    fireEvent.change(screen.getByLabelText(/Confirmar nueva contraseña/), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('al menos 6 caracteres');

    fireEvent.change(screen.getByLabelText(/^Nueva contraseña/), { target: { value: 'clave1234' } });
    fireEvent.change(screen.getByLabelText(/Confirmar nueva contraseña/), { target: { value: 'clave9999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('no coinciden');

    fireEvent.change(screen.getByLabelText(/Confirmar nueva contraseña/), { target: { value: 'clave1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }));
    await waitFor(() => expect(AuthAPI.resetPassword).toHaveBeenCalledWith('tok-1234567890', 'clave1234'));
    expect(await screen.findByRole('alert')).toHaveTextContent('restablecida exitosamente');
  });

  it('precarga el código desde el hash de la URL y permite volver al ingreso', async () => {
    window.history.replaceState(null, '', '/#/restablecer?token=hash-tok-12345');
    AuthAPI.resetPassword.mockRejectedValueOnce(new Error('Token expirado'));

    render(<LoginScreen onLogin={vi.fn()} onRegister={vi.fn()} />);
    expect(screen.getByLabelText(/Código de recuperación/)).toHaveValue('hash-tok-12345');

    fireEvent.change(screen.getByLabelText(/^Nueva contraseña/), { target: { value: 'clave1234' } });
    fireEvent.change(screen.getByLabelText(/Confirmar nueva contraseña/), { target: { value: 'clave1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Token expirado');

    fireEvent.click(screen.getByRole('button', { name: 'Volver al ingreso' }));
    expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeVisible();
  });
});
