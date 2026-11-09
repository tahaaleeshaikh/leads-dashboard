import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuditEvent } from '@/types';

export type Theme = 'light' | 'dark' | 'system';
export type StreamStatus = 'connecting' | 'live' | 'polling';

export interface AppNotification {
  id: string;
  kind: 'success' | 'error';
  title: string;
  leadId: string;
  at: number;
  read: boolean;
}

interface UiState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  streamStatus: StreamStatus;
  setStreamStatus: (s: StreamStatus) => void;
  notifications: AppNotification[];
  pushNotification: (n: Omit<AppNotification, 'id' | 'at' | 'read'>) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
}

/** UI-only state. Server data lives in TanStack Query, never here. */
export const useUi = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      streamStatus: 'connecting',
      setStreamStatus: (streamStatus) => set({ streamStatus }),
      notifications: [],
      pushNotification: (n) =>
        set((s) => ({
          notifications: [{ ...n, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), read: false }, ...s.notifications].slice(0, 30),
        })),
      markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      clearNotifications: () => set({ notifications: [] }),
    }),
    { name: 'leadscope-ui', partialize: (s) => ({ theme: s.theme }) },
  ),
);

export type { AuditEvent };
