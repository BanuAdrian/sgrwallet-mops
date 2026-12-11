import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import ManagerRegistrationPage from './ManagerRegistrationPage';

vi.mock('../services/api', () => ({
  default: { post: vi.fn() }
}));

describe('ManagerRegistrationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits the manager registration and shows the pending confirmation', async () => {
    api.post.mockResolvedValue({
      data: { message: 'Cererea așteaptă aprobarea.' }
    });

    render(
      <MemoryRouter>
        <ManagerRegistrationPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nume magazin'), { target: { value: 'Magazin' } });
    fireEvent.change(screen.getByLabelText('Nume reprezentant'), { target: { value: 'Ana Pop' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText('Telefon'), { target: { value: '0712345678' } });
    fireEvent.change(screen.getByLabelText('Parolă'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Trimite cererea' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/register-manager', {
        storeName: 'Magazin',
        representativeName: 'Ana Pop',
        email: 'ana@example.com',
        phone: '0712345678',
        password: 'password123'
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Cererea așteaptă aprobarea.');
  });
});
