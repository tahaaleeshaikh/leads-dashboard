import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { API_BASE } from '@/api/client';
import type { QueueResponse } from '@/api/audits';
import { useUi } from '@/store/ui';
import type { AuditDetail, AuditEvent } from '@/types';

const TERMINAL = new Set(['done', 'failed', 'cancelled']);
const POLL_MS = 3000;

/** Patches live progress into every cached copy of the audit (no refetch needed for progress ticks). */
export function applyAuditEvent(qc: QueryClient, e: AuditEvent): void {
  qc.setQueriesData<QueueResponse>({ queryKey: ['audits'] }, (old) => {
    if (!old?.data) return old;
    return {
      ...old,
      data: old.data.map((a) => (a.id === e.auditId ? { ...a, status: e.status, step: e.step, progress: e.progress, healthScore: e.healthScore ?? a.healthScore, error: e.error ?? a.error } : a)),
    };
  });
  qc.setQueryData<AuditDetail>(['audit', e.auditId], (old) =>
    old ? { ...old, audit: { ...old.audit, status: e.status, step: e.step, progress: e.progress, error: e.error ?? old.audit.error } } : old,
  );
  qc.setQueriesData<{ id: string; status: string; step: string; progress: number }[]>({ queryKey: ['lead-audits', e.leadId] }, (old) =>
    old?.map((a) => (a.id === e.auditId ? { ...a, status: e.status, step: e.step, progress: e.progress } : a)),
  );
}

/**
 * Subscribes to Server-Sent Events (/api/audits/stream) and updates the query cache.
 * If the stream fails, falls back to polling every 3 seconds until it reconnects.
 */
export function useAuditStream(): void {
  const qc = useQueryClient();
  const setStatus = useUi((s) => s.setStreamStatus);
  const push = useUi((s) => s.pushNotification);

  useEffect(() => {
    let source: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let stopped = false;

    const refreshAll = () => {
      void qc.invalidateQueries({ queryKey: ['audits'] });
      void qc.invalidateQueries({ queryKey: ['lead'] });
      void qc.invalidateQueries({ queryKey: ['lead-audits'] });
      void qc.invalidateQueries({ queryKey: ['audit'] });
      void qc.invalidateQueries({ queryKey: ['leads'] });
    };
    const startPolling = () => {
      if (pollTimer) return;
      setStatus('polling');
      pollTimer = setInterval(() => {
        if (document.visibilityState === 'visible') refreshAll();
      }, POLL_MS);
    };
    const stopPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    };

    const connect = () => {
      if (stopped || typeof EventSource === 'undefined') return startPolling();
      source = new EventSource(`${API_BASE}/audits/stream`, { withCredentials: true });
      source.onopen = () => {
        stopPolling();
        setStatus('live');
        refreshAll(); // catch up on anything missed while disconnected
      };
      source.addEventListener('audit', (ev) => {
        let e: AuditEvent;
        try {
          e = JSON.parse((ev as MessageEvent<string>).data) as AuditEvent;
        } catch {
          return;
        }
        applyAuditEvent(qc, e);
        if (TERMINAL.has(e.status) || e.status === 'queued') {
          void qc.invalidateQueries({ queryKey: ['leads'] });
          void qc.invalidateQueries({ queryKey: ['lead', e.leadId] });
          void qc.invalidateQueries({ queryKey: ['audits'] });
          void qc.invalidateQueries({ queryKey: ['lead-audits', e.leadId] });
          void qc.invalidateQueries({ queryKey: ['lead-activities', e.leadId] });
          void qc.invalidateQueries({ queryKey: ['dashboard'] });
          void qc.invalidateQueries({ queryKey: ['audit', e.auditId] });
        }
        if (e.status === 'done') push({ kind: 'success', title: 'Audit finished', leadId: e.leadId });
        if (e.status === 'failed') push({ kind: 'error', title: e.error ?? 'An audit failed', leadId: e.leadId });
      });
      source.onerror = () => {
        // EventSource reconnects by itself; poll in the meantime
        startPolling();
      };
    };

    connect();
    return () => {
      stopped = true;
      source?.close();
      stopPolling();
    };
  }, [qc, setStatus, push]);
}
