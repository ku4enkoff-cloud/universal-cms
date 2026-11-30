import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { api, Paginated } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type PageRow = {
  id: string;
  title: string;
  slug: string;
  path: string;
  status: string;
  updatedAt: string;
};

export function PagesListPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['pages'],
    queryFn: () => api<Paginated<PageRow>>('/admin/pages?pageSize=100&sort=-updatedAt'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/pages/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Page archived');
      qc.invalidateQueries({ queryKey: ['pages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Pages</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            Manage site structure, drafts, and publish state
          </p>
        </div>
        <Button asChild>
          <Link to="/pages/new">
            <Plus className="h-4 w-4" />
            New page
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All pages</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-[var(--color-muted-foreground)]">Loading…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-muted-foreground)]">
                    <th className="px-2 py-2 font-medium">Title</th>
                    <th className="px-2 py-2 font-medium">Path</th>
                    <th className="px-2 py-2 font-medium">Status</th>
                    <th className="px-2 py-2 font-medium">Updated</th>
                    <th className="px-2 py-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {data?.data.map((page) => (
                    <tr key={page.id} className="border-b border-[var(--color-border)]/70">
                      <td className="px-2 py-3 font-medium">
                        <Link className="hover:underline" to={`/pages/${page.id}`}>
                          {page.title}
                        </Link>
                      </td>
                      <td className="px-2 py-3 font-mono text-xs">{page.path}</td>
                      <td className="px-2 py-3">
                        <Badge
                          variant={
                            page.status === 'PUBLISHED'
                              ? 'success'
                              : page.status === 'DRAFT'
                                ? 'warning'
                                : 'secondary'
                          }
                        >
                          {page.status}
                        </Badge>
                      </td>
                      <td className="px-2 py-3 text-[var(--color-muted-foreground)]">
                        {new Date(page.updatedAt).toLocaleString()}
                      </td>
                      <td className="px-2 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm('Archive this page?')) remove.mutate(page.id);
                          }}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
