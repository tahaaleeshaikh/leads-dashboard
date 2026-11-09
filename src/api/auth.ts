import type { User } from '@/types';
import { http, setCsrfToken } from './client';

export const authApi = {
  async me(): Promise<User> {
    const user = await http.get<User>('/auth/me');
    setCsrfToken(user.csrfToken);
    return user;
  },
  async login(input: { email: string; password: string }): Promise<User> {
    const user = await http.post<User>('/auth/login', input);
    setCsrfToken(user.csrfToken);
    return user;
  },
  async register(input: { name: string; email: string; password: string }): Promise<User> {
    const user = await http.post<User>('/auth/register', input);
    setCsrfToken(user.csrfToken);
    return user;
  },
  async logout(): Promise<void> {
    await http.post('/auth/logout');
    setCsrfToken(null);
  },
  registrationOpen: () => http.get<{ open: boolean }>('/auth/registration'),
};
