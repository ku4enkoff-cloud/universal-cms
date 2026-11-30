import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type Stats = {
  pages: number;
  publishedPages: number;
  drafts: number;
  users: number;
  media: number;
  forms: number;
  newSubmissions: number;
  contentTypes: number;
  entries: number;
  menus: number;
};

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api<Stats>('/admin/dashboard/stats'),
  });

  const cards = [
    { label: 'Pages', value: data?.pages, to: '/pages' },
    { label: 'Published', value: data?.publishedPages, to: '/pages' },
    { label: 'Drafts', value: data?.drafts, to: '/pages' },
    { label: 'Entries', value: data?.entries, to: '/content-types' },
    { label: 'Media', value: data?.media, to: '/media' },
    { label: 'Forms', value: data?.forms, to: '/forms' },
    { label: 'New submissions', value: data?.newSubmissions, to: '/forms' },
    { label: 'Users', value: data?.users, to: '/users' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            Overview of content and activity
          </p>
        </div>
        <Button asChild>
          <Link to="/pages/new">New page</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} to={card.to}>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-[var(--color-muted-foreground)]">
                  {card.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold tracking-tight">
                  {isLoading ? '—' : (card.value ?? 0)}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
