import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, Paginated } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

type FormRow = {
  id: string;
  slug: string;
  name: string;
  isActive: boolean;
  _count?: { fields: number; submissions: number };
};

type Submission = {
  id: string;
  payload: Record<string, unknown>;
  status: string;
  createdAt: string;
};

export function FormsPage() {
  const qc = useQueryClient();
  const { data: forms } = useQuery({
    queryKey: ['forms'],
    queryFn: () => api<FormRow[]>('/admin/forms'),
  });
  const [selected, setSelected] = useState<string>('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');

  const { data: submissions } = useQuery({
    queryKey: ['submissions', selected],
    enabled: !!selected,
    queryFn: () => api<Paginated<Submission>>(`/admin/forms/${selected}/submissions`),
  });

  const create = useMutation({
    mutationFn: () =>
      api<FormRow>('/admin/forms', { method: 'POST', body: JSON.stringify({ name, slug }) }),
    onSuccess: async (form) => {
      await api(`/admin/forms/${form.id}/fields`, {
        method: 'PUT',
        body: JSON.stringify({
          fields: [
            { key: 'name', label: 'Name', fieldType: 'text', isRequired: true, sortOrder: 0 },
            { key: 'email', label: 'Email', fieldType: 'email', isRequired: true, sortOrder: 1 },
            { key: 'message', label: 'Message', fieldType: 'textarea', isRequired: false, sortOrder: 2 },
          ],
        }),
      });
      toast.success('Form created');
      setName('');
      setSlug('');
      qc.invalidateQueries({ queryKey: ['forms'] });
      setSelected(form.id);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const markRead = useMutation({
    mutationFn: (sid: string) =>
      api(`/admin/forms/${selected}/submissions/${sid}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'read' }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions', selected] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Forms</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Definitions and submission inbox
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Forms</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(forms ?? []).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelected(f.id)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                  selected === f.id ? 'bg-[var(--color-muted)] font-medium' : 'hover:bg-[var(--color-muted)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span>{f.name}</span>
                  <Badge variant="secondary">{f._count?.submissions ?? 0}</Badge>
                </div>
                <div className="font-mono text-xs text-[var(--color-muted-foreground)]">{f.slug}</div>
              </button>
            ))}
            <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
              <Label>New form</Label>
              <Input placeholder="name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input placeholder="slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
              <Button size="sm" onClick={() => create.mutate()} disabled={create.isPending}>
                Create
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            {!selected ? (
              <p className="text-sm text-[var(--color-muted-foreground)]">Select a form</p>
            ) : (
              <div className="space-y-3">
                {(submissions?.data ?? []).map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg border border-[var(--color-border)] bg-white p-3 text-sm"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <Badge variant={s.status === 'new' ? 'warning' : 'secondary'}>{s.status}</Badge>
                      <span className="text-xs text-[var(--color-muted-foreground)]">
                        {new Date(s.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <pre className="overflow-x-auto rounded-md bg-[var(--color-muted)] p-2 font-mono text-xs">
                      {JSON.stringify(s.payload, null, 2)}
                    </pre>
                    {s.status === 'new' && (
                      <Button
                        className="mt-2"
                        size="sm"
                        variant="outline"
                        onClick={() => markRead.mutate(s.id)}
                      >
                        Mark read
                      </Button>
                    )}
                  </div>
                ))}
                {(submissions?.data ?? []).length === 0 && (
                  <p className="text-sm text-[var(--color-muted-foreground)]">No submissions yet</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
