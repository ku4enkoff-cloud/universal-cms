import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { api, Paginated } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ContentType = {
  id: string;
  key: string;
  name: string;
  description?: string | null;
};

type Entry = {
  id: string;
  title: string;
  slug: string;
  status: string;
};

export function ContentTypesPage() {
  const qc = useQueryClient();
  const { data: types } = useQuery({
    queryKey: ['content-types'],
    queryFn: () => api<ContentType[]>('/admin/content-types'),
  });
  const [selected, setSelected] = useState<string>('services');
  const { data: entries } = useQuery({
    queryKey: ['entries', selected],
    enabled: !!selected,
    queryFn: () => api<Paginated<Entry>>(`/admin/content-types/${selected}/entries`),
  });

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');

  const create = useMutation({
    mutationFn: () =>
      api(`/admin/content-types/${selected}/entries`, {
        method: 'POST',
        body: JSON.stringify({ title, slug, data: {} }),
      }),
    onSuccess: () => {
      toast.success('Entry created');
      setTitle('');
      setSlug('');
      qc.invalidateQueries({ queryKey: ['entries', selected] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Content Types</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          CPT definitions and entries
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Types</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {(types ?? []).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelected(t.key)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                  selected === t.key ? 'bg-[var(--color-muted)] font-medium' : 'hover:bg-[var(--color-muted)]'
                }`}
              >
                <div>{t.name}</div>
                <div className="font-mono text-xs text-[var(--color-muted-foreground)]">{t.key}</div>
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>New entry in “{selected}”</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
              <div className="flex items-end">
                <Button onClick={() => create.mutate()} disabled={create.isPending}>
                  Create
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Entries</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-muted-foreground)]">
                    <th className="px-2 py-2">Title</th>
                    <th className="px-2 py-2">Slug</th>
                    <th className="px-2 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(entries?.data ?? []).map((e) => (
                    <tr key={e.id} className="border-b border-[var(--color-border)]/70">
                      <td className="px-2 py-3 font-medium">
                        <Link className="hover:underline" to={`/content-types/${selected}/entries/${e.id}`}>
                          {e.title}
                        </Link>
                      </td>
                      <td className="px-2 py-3 font-mono text-xs">{e.slug}</td>
                      <td className="px-2 py-3">{e.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
