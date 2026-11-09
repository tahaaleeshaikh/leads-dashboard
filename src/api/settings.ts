import type { DashboardOverview, Settings } from '@/types';
import { http, qs } from './client';

export type ProfileUpdate = Partial<Pick<Settings, 'agencyName' | 'logoUrl' | 'brandColor' | 'signature' | 'website' | 'address' | 'contactEmail' | 'contactPhone' | 'services' | 'monthlyBudget'>>;

export const settingsApi = {
  get: () => http.get<Settings>('/settings'),
  update: (patch: ProfileUpdate) => http.put<Settings>('/settings', patch),
};

export const dashboardApi = {
  overview: (range: { days?: number; from?: string; to?: string }) => http.get<DashboardOverview>(`/dashboard/overview${qs(range)}`),
};
