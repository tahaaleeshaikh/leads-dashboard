import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import { auditsApi } from '@/api/audits';
import { leadsApi, type BulkOperation, type LeadFilters, type LeadPatch, type NewLead } from '@/api/leads';
import { plural } from '@/lib/format';
import type { Lead, PageMeta } from '@/types';

export function useLeads(filters: LeadFilters) {
  return useQuery({
    queryKey: ['leads', filters],
    queryFn: ({ signal }) => leadsApi.list(filters, signal),
    placeholderData: keepPreviousData,
    // New leads get their contact details in the background: refresh until every row on screen is done.
    refetchInterval: (q) => (q.state.data?.data.some(contactsPending) ? 5_000 : false),
  });
}

export function useLeadOptions() {
  return useQuery({ queryKey: ['lead-options'], queryFn: leadsApi.options, staleTime: 60_000 });
}

/** A new lead's contact details are found in the background (about half a minute); poll until that finishes. */
export function contactsPending(lead: Lead | undefined): boolean {
  if (!lead) return false;
  if (lead.contactsStatus === 'running') return true;
  return !lead.contactsStatus && Date.now() - new Date(lead.createdAt).getTime() < 3 * 60_000;
}

export function useLead(id: string) {
  return useQuery({
    queryKey: ['lead', id],
    queryFn: () => leadsApi.get(id),
    enabled: !!id,
    refetchInterval: (q) => (contactsPending(q.state.data) ? 4_000 : false),
  });
}

export function useLeadActivities(id: string, enabled: boolean) {
  return useQuery({ queryKey: ['lead-activities', id], queryFn: () => leadsApi.activities(id), enabled });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewLead) => leadsApi.create(input),
    onSuccess: (lead) => {
      void qc.invalidateQueries({ queryKey: ['leads'] });
      void qc.invalidateQueries({ queryKey: ['lead-options'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`${lead.businessName} added`);
    },
  });
}

/** Optimistic update: the UI changes instantly and rolls back if the server refuses. */
export function useUpdateLead(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: LeadPatch) => leadsApi.update(id, patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: ['lead', id] });
      const previous = qc.getQueryData<Lead>(['lead', id]);
      if (previous) qc.setQueryData<Lead>(['lead', id], { ...previous, ...patch });
      return { previous };
    },
    onError: (err, _patch, ctx) => {
      if (ctx?.previous) qc.setQueryData(['lead', id], ctx.previous);
      toast.error(errorMessage(err));
    },
    onSuccess: (lead) => {
      qc.setQueryData(['lead', id], lead);
      void qc.invalidateQueries({ queryKey: ['leads'] });
      void qc.invalidateQueries({ queryKey: ['lead-activities', id] });
      void qc.invalidateQueries({ queryKey: ['lead-options'] });
    },
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => leadsApi.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['leads'] });
      void qc.invalidateQueries({ queryKey: ['audits'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Lead deleted');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useBulkLeads() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, operation }: { ids: string[]; operation: BulkOperation }) => leadsApi.bulk(ids, operation),
    onSuccess: (r, { operation }) => {
      void qc.invalidateQueries({ queryKey: ['leads'] });
      void qc.invalidateQueries({ queryKey: ['lead-options'] });
      void qc.invalidateQueries({ queryKey: ['audits'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      const skipped = r.skipped?.length ?? 0;
      const verb = { audit: 'queued for audit', addTag: 'tagged', removeTag: 'untagged', status: 'updated', delete: 'deleted' }[operation.action];
      toast.success(`${plural(r.affected, 'lead')} ${verb}${skipped ? `, ${skipped} skipped (${r.skipped?.[0]?.reason ?? ''})` : ''}`);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useStartAudit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (leadId: string) => auditsApi.start(leadId),
    onSuccess: (_r, leadId) => {
      void qc.invalidateQueries({ queryKey: ['lead', leadId] });
      void qc.invalidateQueries({ queryKey: ['lead-audits', leadId] });
      void qc.invalidateQueries({ queryKey: ['audits'] });
      void qc.invalidateQueries({ queryKey: ['lead-activities', leadId] });
      toast.success('Audit started');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export type LeadsPage = { data: Lead[]; meta: PageMeta };
