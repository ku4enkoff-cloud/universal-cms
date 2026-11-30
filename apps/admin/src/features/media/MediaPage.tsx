import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Upload, Trash2 } from 'lucide-react';
import { api, Paginated } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type MediaAsset = {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  url: string;
  alt?: string | null;
  createdAt: string;
};

export function MediaPage() {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['media', q],
    queryFn: () =>
      api<Paginated<MediaAsset>>(
        `/admin/media?pageSize=60${q ? `&q=${encodeURIComponent(q)}` : ''}`,
      ),
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append('file', file);
      return api('/admin/media', { method: 'POST', body, formData: true });
    },
    onSuccess: () => {
      toast.success('Uploaded');
      qc.invalidateQueries({ queryKey: ['media'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/media/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Deleted');
      qc.invalidateQueries({ queryKey: ['media'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Media</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            Upload and manage assets
          </p>
        </div>
        <div className="flex gap-2">
          <Input
            className="w-56"
            placeholder="Search…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept="image/*,application/pdf"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload.mutate(file);
              e.target.value = '';
            }}
          />
          <Button onClick={() => inputRef.current?.click()} disabled={upload.isPending}>
            <Upload className="h-4 w-4" />
            Upload
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Library</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-[var(--color-muted-foreground)]">Loading…</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(data?.data ?? []).map((asset) => (
                <div
                  key={asset.id}
                  className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white"
                >
                  <div className="flex aspect-video items-center justify-center bg-[var(--color-muted)]">
                    {asset.mimeType.startsWith('image/') ? (
                      <img src={asset.url} alt={asset.alt ?? asset.filename} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs text-[var(--color-muted-foreground)]">{asset.mimeType}</span>
                    )}
                  </div>
                  <div className="space-y-2 p-3">
                    <div className="truncate text-sm font-medium">{asset.filename}</div>
                    <div className="truncate font-mono text-[11px] text-[var(--color-muted-foreground)]">
                      {asset.id}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await navigator.clipboard.writeText(asset.id);
                          toast.success('Copied image ID');
                        }}
                      >
                        Copy ID
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm('Delete asset?')) remove.mutate(asset.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
