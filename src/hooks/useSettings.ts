import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { settingsApi, type ProfileUpdate } from '@/api/settings';

export const SETTINGS_KEY = ['settings'] as const;

export function useSettings() {
  return useQuery({ queryKey: SETTINGS_KEY, queryFn: settingsApi.get, staleTime: 60_000 });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: ProfileUpdate) => settingsApi.update(patch),
    onSuccess: (data) => {
      qc.setQueryData(SETTINGS_KEY, data);
      toast.success('Settings saved');
    },
  });
}
