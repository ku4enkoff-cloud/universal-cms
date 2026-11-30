import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { BlockListEditor, type EditorBlock } from './BlockEditor';
import { defaultBlockData, knownBlockTypes } from './block-fields';

type PageDetail = {
  id: string;
  title: string;
  slug: string;
  path: string;
  status: string;
  templateKey?: string | null;
  seo?: {
    metaTitle?: string | null;
    metaDescription?: string | null;
    canonicalUrl?: string | null;
    noindex?: boolean;
  } | null;
  blocks: Array<{
    id: string;
    type: string;
    data: Record<string, unknown>;
    isVisible: boolean;
    sortOrder: number;
  }>;
};

function toEditorBlocks(page?: PageDetail | null): EditorBlock[] {
  return (page?.blocks ?? []).map((b) => ({
    clientId: b.id,
    id: b.id,
    type: b.type,
    data: b.data ?? {},
    isVisible: b.isVisible,
  }));
}

export function PageEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { canPublish } = useAuth();

  const { data: page } = useQuery({
    queryKey: ['page', id],
    enabled: !isNew,
    queryFn: () => api<PageDetail>(`/admin/pages/${id}`),
  });

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState('DRAFT');
  const [templateKey, setTemplateKey] = useState('default');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [noindex, setNoindex] = useState(false);
  const [blocks, setBlocks] = useState<EditorBlock[]>([]);
  const [addType, setAddType] = useState('hero');

  useEffect(() => {
    if (!page) return;
    setTitle(page.title);
    setSlug(page.slug);
    setStatus(page.status);
    setTemplateKey(page.templateKey ?? 'default');
    setMetaTitle(page.seo?.metaTitle ?? '');
    setMetaDescription(page.seo?.metaDescription ?? '');
    setCanonicalUrl(page.seo?.canonicalUrl ?? '');
    setNoindex(!!page.seo?.noindex);
    setBlocks(toEditorBlocks(page));
  }, [page]);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        title,
        slug,
        status,
        templateKey,
        seo: {
          metaTitle: metaTitle || undefined,
          metaDescription: metaDescription || undefined,
          canonicalUrl: canonicalUrl || undefined,
          noindex,
        },
      };

      let pageId = id!;
      if (isNew) {
        const created = await api<PageDetail>('/admin/pages', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        pageId = created.id;
      } else {
        await api(`/admin/pages/${pageId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }

      await api(`/admin/pages/${pageId}/blocks`, {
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

      return pageId;
    },
    onSuccess: (pageId) => {
      toast.success('Saved');
      qc.invalidateQueries({ queryKey: ['pages'] });
      qc.invalidateQueries({ queryKey: ['page', pageId] });
      if (isNew) navigate(`/pages/${pageId}`, { replace: true });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const publish = useMutation({
    mutationFn: () => api(`/admin/pages/${id}/publish`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Published');
      qc.invalidateQueries({ queryKey: ['page', id] });
      qc.invalidateQueries({ queryKey: ['pages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const preview = useMutation({
    mutationFn: () =>
      api<{ previewToken: string }>(`/admin/pages/${id}/preview-token`, { method: 'POST' }),
    onSuccess: (res) => {
      const path = page?.path || '/';
      const url = `/api/v1/preview/pages${path === '/' ? '/' : path}?previewToken=${res.previewToken}`;
      window.open(url, '_blank');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm text-[var(--color-muted-foreground)]">
            <Link to="/pages" className="hover:underline">
              Pages
            </Link>
            <span className="mx-2">/</span>
            {isNew ? 'New' : title || 'Edit'}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {isNew ? 'Create page' : 'Edit page'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isNew && (
            <Button variant="outline" onClick={() => preview.mutate()} disabled={preview.isPending}>
              Preview
            </Button>
          )}
          <Button variant="secondary" onClick={() => save.mutate()} disabled={save.isPending}>
            Save draft
          </Button>
          {!isNew && canPublish && (
            <Button onClick={() => publish.mutate()} disabled={publish.isPending}>
              Publish
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Content</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5 md:col-span-2">
                <Label>Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="services" />
              </div>
              <div className="space-y-1.5">
                <Label>Template</Label>
                <Input value={templateKey} onChange={(e) => setTemplateKey(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="DRAFT">DRAFT</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="SCHEDULED">SCHEDULED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Blocks</CardTitle>
              <div className="flex items-center gap-2">
                <Select value={addType} onChange={(e) => setAddType(e.target.value)}>
                  {knownBlockTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    setBlocks((prev) => [
                      ...prev,
                      {
                        clientId: crypto.randomUUID(),
                        type: addType,
                        data: defaultBlockData(addType),
                        isVisible: true,
                      },
                    ])
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {blocks.length === 0 ? (
                <p className="text-sm text-[var(--color-muted-foreground)]">
                  No blocks yet. Add a hero, text, FAQ, or CTA to get started.
                </p>
              ) : (
                <BlockListEditor blocks={blocks} onChange={setBlocks} />
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>SEO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label>Meta title</Label>
              <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Meta description</Label>
              <Textarea
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Canonical URL</Label>
              <Input value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={noindex}
                onChange={(e) => setNoindex(e.target.checked)}
              />
              noindex
            </label>
            {!isNew && page?.path ? (
              <p className="text-xs text-[var(--color-muted-foreground)]">
                Path: <span className="font-mono">{page.path}</span>
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
