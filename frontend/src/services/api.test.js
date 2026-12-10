import { afterEach, describe, expect, it, vi } from 'vitest';
import api from './api';

const originalAdapter = api.defaults.adapter;

function captureRequest() {
  const adapter = vi.fn(async (config) => ({
    data: {},
    status: 200,
    statusText: 'OK',
    headers: {},
    config
  }));
  api.defaults.adapter = adapter;
  return adapter;
}

describe('API authentication interceptor', () => {
  afterEach(() => {
    localStorage.clear();
    api.defaults.adapter = originalAdapter;
  });

  it.each(['/auth/login', '/auth/register', '/auth/register-manager'])(
    'does not attach a stored token to %s',
    async (url) => {
      localStorage.setItem('sgr_token', 'expired-token');
      const adapter = captureRequest();

      await api.post(url, {});

      expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBeUndefined();
    }
  );

  it('attaches a stored token to authenticated requests', async () => {
    localStorage.setItem('sgr_token', 'valid-token');
    const adapter = captureRequest();

    await api.get('/vouchers');

    expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBe('Bearer valid-token');
  });
});
