import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Setting = { id: string; key: string; group: string; value: unknown };

export function SettingsPage() {
  const { canEditSettings } = useAuth();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api<Setting[]>('/admin/settings'),
  });
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!data) return;
    const next: Record<string, string> = {};
    for (const s of data) {
      next[s.key] = typeof s.value === 'string' ? s.value : JSON.stringify(s.value);
    }
    setValues(next);
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      const groups = new Map<string, Record<string, unknown>>();
      for (const [key, raw] of Object.entries(values)) {
        const group = key.split('.')[0] || 'site';
        if (!groups.has(group)) groups.set(group, {});
        let parsed: unknown = raw;
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = raw;
        }
        groups.get(group)![key] = parsed;
      }
      for (const [group, groupValues] of groups) {
        await api(`/admin/settings/group/${group}`, {
          method: 'PUT',
          body: JSON.stringify({ values: groupValues }),
        });
      }
    },
    onSuccess: () => {
      toast.success('Settings saved');
      qc.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            Site-wide configuration
          </p>
        </div>
        {canEditSettings && (
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            Save
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Keys</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {(data ?? []).map((s) => (
            <div key={s.key} className="space-y-1.5">
              <Label>
                {s.key}{' '}
                <span className="text-[var(--color-muted-foreground)]">({s.group})</span>
              </Label>
              <Input
                value={values[s.key] ?? ''}
                disabled={!canEditSettings}
                onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))}
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
