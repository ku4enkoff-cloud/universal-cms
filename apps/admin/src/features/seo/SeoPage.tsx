import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';

type SeoMeta = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  ogImageId?: string | null;
  noindex?: boolean;
  extra?: {
    googleSiteVerification?: string;
    yandexVerification?: string;
    robotsTxt?: string;
  } | null;
};

type Redirect = {
  id: string;
  fromPath: string;
  toPath: string;
  type: 'PERMANENT' | 'TEMPORARY';
  isActive: boolean;
};

export function SeoPage() {
  const qc = useQueryClient();
  const { data: global } = useQuery({
    queryKey: ['seo-global'],
    queryFn: () => api<SeoMeta | null>('/admin/seo/global'),
  });
  const { data: redirects } = useQuery({
    queryKey: ['redirects'],
    queryFn: () => api<Redirect[]>('/admin/redirects'),
  });

  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [ogImageId, setOgImageId] = useState('');
  const [noindex, setNoindex] = useState(false);
  const [gsc, setGsc] = useState('');
  const [yandex, setYandex] = useState('');
  const [robotsTxt, setRobotsTxt] = useState('');
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');
  const [type, setType] = useState<'PERMANENT' | 'TEMPORARY'>('PERMANENT');

  useEffect(() => {
    if (!global) return;
    setMetaTitle(global.metaTitle ?? '');
    setMetaDescription(global.metaDescription ?? '');
    setCanonicalUrl(global.canonicalUrl ?? '');
    setOgImageId(global.ogImageId ?? '');
    setNoindex(!!global.noindex);
    setGsc(global.extra?.googleSiteVerification ?? '');
    setYandex(global.extra?.yandexVerification ?? '');
    setRobotsTxt(global.extra?.robotsTxt ?? '');
  }, [global]);

  const saveGlobal = useMutation({
    mutationFn: () =>
      api('/admin/seo/global', {
        method: 'PATCH',
        body: JSON.stringify({
          metaTitle,
          metaDescription,
          canonicalUrl,
          ogImageId: ogImageId || null,
          noindex,
          extra: {
            googleSiteVerification: gsc || undefined,
            yandexVerification: yandex || undefined,
            robotsTxt: robotsTxt || undefined,
          },
        }),
      }),
    onSuccess: () => {
      toast.success('Global SEO saved');
      qc.invalidateQueries({ queryKey: ['seo-global'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createRedirect = useMutation({
    mutationFn: () =>
      api('/admin/redirects', {
        method: 'POST',
        body: JSON.stringify({ fromPath, toPath, type }),
      }),
    onSuccess: () => {
      toast.success('Redirect created');
      setFromPath('');
      setToPath('');
      qc.invalidateQueries({ queryKey: ['redirects'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeRedirect = useMutation({
    mutationFn: (id: string) => api(`/admin/redirects/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['redirects'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">SEO</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            Global defaults, verification, robots, redirects
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/api/v1/seo/robots.txt" target="_blank" rel="noreferrer">
              robots.txt
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href="/api/v1/seo/sitemap.xml" target="_blank" rel="noreferrer">
              sitemap.xml
            </a>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Global meta & OG</CardTitle>
          <Button size="sm" onClick={() => saveGlobal.mutate()} disabled={saveGlobal.isPending}>
            Save
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label>Meta title</Label>
            <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Meta description</Label>
            <Textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Canonical URL</Label>
            <Input value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>OG image ID</Label>
            <Input
              value={ogImageId}
              onChange={(e) => setOgImageId(e.target.value)}
              placeholder="media uuid"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Google Search Console verification</Label>
            <Input value={gsc} onChange={(e) => setGsc(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Yandex verification</Label>
            <Input value={yandex} onChange={(e) => setYandex(e.target.value)} />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Custom robots.txt (optional)</Label>
            <Textarea
              className="font-mono text-xs"
              value={robotsTxt}
              onChange={(e) => setRobotsTxt(e.target.value)}
              placeholder={'User-agent: *\nAllow: /'}
            />
          </div>
          <label className="flex items-center gap-2 self-end text-sm">
            <input type="checkbox" checked={noindex} onChange={(e) => setNoindex(e.target.checked)} />
            noindex site-wide default
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Redirects (301 / 302)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Input placeholder="/old" value={fromPath} onChange={(e) => setFromPath(e.target.value)} />
            <Input placeholder="/new" value={toPath} onChange={(e) => setToPath(e.target.value)} />
            <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option value="PERMANENT">301</option>
              <option value="TEMPORARY">302</option>
            </Select>
            <Button onClick={() => createRedirect.mutate()} disabled={createRedirect.isPending}>
              Add
            </Button>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-[var(--color-muted-foreground)]">
                <th className="px-2 py-2">From</th>
                <th className="px-2 py-2">To</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {(redirects ?? []).map((r) => (
                <tr key={r.id} className="border-b border-[var(--color-border)]/70">
                  <td className="px-2 py-3 font-mono text-xs">{r.fromPath}</td>
                  <td className="px-2 py-3 font-mono text-xs">{r.toPath}</td>
                  <td className="px-2 py-3">{r.type === 'PERMANENT' ? '301' : '302'}</td>
                  <td className="px-2 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => removeRedirect.mutate(r.id)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
