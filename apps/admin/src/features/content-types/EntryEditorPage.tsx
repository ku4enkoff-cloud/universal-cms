import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { BlockListEditor, type EditorBlock } from '@/features/pages/BlockEditor';
import { defaultBlockData } from '@/features/pages/block-fields';

type Entry = {
  id: string;
  title: string;
  slug: string;
  status: string;
  data: Record<string, unknown>;
  blocks: Array<{
    id: string;
    type: string;
    data: Record<string, unknown>;
    isVisible: boolean;
  }>;
};

export function EntryEditorPage() {
  const { key = '', id = '' } = useParams();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['entry', key, id],
    queryFn: () => api<Entry>(`/admin/content-types/${key}/entries/${id}`),
  });

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState('DRAFT');
  const [dataJson, setDataJson] = useState('{}');
  const [blocks, setBlocks] = useState<EditorBlock[]>([]);

  useEffect(() => {
    if (!data) return;
    setTitle(data.title);
    setSlug(data.slug);
    setStatus(data.status);
    setDataJson(JSON.stringify(data.data ?? {}, null, 2));
    setBlocks(
      (data.blocks ?? []).map((b) => ({
        clientId: b.id,
        id: b.id,
        type: b.type,
        data: b.data ?? {},
        isVisible: b.isVisible,
      })),
    );
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(dataJson || '{}');
      } catch {
        throw new Error('Invalid data JSON');
      }
      await api(`/admin/content-types/${key}/entries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, slug, status, data: parsed }),
      });
      await api(`/admin/content-types/${key}/entries/${id}/blocks`, {
        method: 'PUT',
        body: JSON.stringify({
          blocks: blocks.map((b, index) => ({
            id: b.id,
            type: b.type,
            data: b.data,
            sortOrder: index,
            isVisible: b.isVisible,
          })),
        }),
      });
    },
    onSuccess: () => {
      toast.success('Entry saved');
      qc.invalidateQueries({ queryKey: ['entry', key, id] });
      qc.invalidateQueries({ queryKey: ['entries', key] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-sm text-[var(--color-muted-foreground)]">
            <Link to="/content-types" className="hover:underline">
              Content Types
            </Link>
            <span className="mx-2">/</span>
            {key}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Edit entry</h1>
        </div>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          Save
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Slug</Label>
            <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="DRAFT">DRAFT</option>
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </Select>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Data JSON</Label>
            <Textarea
              className="font-mono text-xs"
              value={dataJson}
              onChange={(e) => setDataJson(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Blocks</CardTitle>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setBlocks((prev) => [
                ...prev,
                {
                  clientId: crypto.randomUUID(),
                  type: 'text',
                  data: defaultBlockData('text'),
                  isVisible: true,
                },
              ])
            }
          >
            Add text block
          </Button>
        </CardHeader>
        <CardContent>
          <BlockListEditor blocks={blocks} onChange={setBlocks} />
        </CardContent>
      </Card>
    </div>
  );
}
