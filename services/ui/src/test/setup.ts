import { vi } from 'vitest';

vi.mock('src/boot/auth0', () => ({
  auth0: {
    getAccessTokenSilently: vi.fn().mockResolvedValue('test-token'),
    logout: vi.fn(),
  },
  logout: vi.fn(),
  default: vi.fn(),
}));
