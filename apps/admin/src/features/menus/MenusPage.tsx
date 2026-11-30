import { useEffect, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';

type Menu = { id: string; key: string; name: string; _count?: { items: number } };
type MenuItem = {
  clientId: string;
  id?: string;
  label: string;
  type: 'PAGE' | 'ENTRY' | 'CUSTOM' | 'EXTERNAL';
  url?: string | null;
  sortOrder: number;
  isVisible: boolean;
};

function SortableItem({
  item,
  onChange,
  onRemove,
}: {
  item: MenuItem;
  onChange: (item: MenuItem) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: item.clientId,
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white p-3"
    >
      <button type="button" className="cursor-grab p-1" {...attributes} {...listeners}>
        <GripVertical className="h-4 w-4 text-[var(--color-muted-foreground)]" />
      </button>
      <Input
        className="max-w-[180px]"
        value={item.label}
        onChange={(e) => onChange({ ...item, label: e.target.value })}
      />
      <Select
        className="max-w-[140px]"
        value={item.type}
        onChange={(e) => onChange({ ...item, type: e.target.value as MenuItem['type'] })}
      >
        <option value="CUSTOM">CUSTOM</option>
        <option value="EXTERNAL">EXTERNAL</option>
        <option value="PAGE">PAGE</option>
        <option value="ENTRY">ENTRY</option>
      </Select>
      <Input
        className="min-w-[160px] flex-1"
        placeholder="URL"
        value={item.url ?? ''}
        onChange={(e) => onChange({ ...item, url: e.target.value })}
      />
      <Button type="button" variant="ghost" size="icon" onClick={onRemove}>
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function MenusPage() {
  const qc = useQueryClient();
  const { data: menus } = useQuery({
    queryKey: ['menus'],
    queryFn: () => api<Menu[]>('/admin/menus'),
  });
  const [selectedId, setSelectedId] = useState<string>('');
  const { data: menu } = useQuery({
    queryKey: ['menu', selectedId],
    enabled: !!selectedId,
    queryFn: () =>
      api<Menu & { items: Array<MenuItem & { id: string }> }>(`/admin/menus/${selectedId}`),
  });

  const [items, setItems] = useState<MenuItem[]>([]);
  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (menus?.length && !selectedId) setSelectedId(menus[0].id);
  }, [menus, selectedId]);

  useEffect(() => {
    if (!menu) return;
    setItems(
      menu.items.map((i) => ({
        clientId: i.id,
        id: i.id,
        label: i.label,
        type: i.type,
        url: i.url,
        sortOrder: i.sortOrder,
        isVisible: i.isVisible,
      })),
    );
  }, [menu]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const createMenu = useMutation({
    mutationFn: () =>
      api('/admin/menus', { method: 'POST', body: JSON.stringify({ key: newKey, name: newName }) }),
    onSuccess: () => {
      toast.success('Menu created');
      setNewKey('');
      setNewName('');
      qc.invalidateQueries({ queryKey: ['menus'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveItems = useMutation({
    mutationFn: () =>
      api(`/admin/menus/${selectedId}/items`, {
        method: 'PUT',
        body: JSON.stringify({
          items: items.map((item, index) => ({
            id: item.id,
            label: item.label,
            type: item.type,
            url: item.url,
            sortOrder: index,
            isVisible: item.isVisible,
          })),
        }),
      }),
    onSuccess: () => {
      toast.success('Menu items saved');
      qc.invalidateQueries({ queryKey: ['menu', selectedId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.clientId === active.id);
    const newIndex = items.findIndex((i) => i.clientId === over.id);
    setItems(arrayMove(items, oldIndex, newIndex));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Menus</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Locations and drag-and-drop items
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Locations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(menus ?? []).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                  selectedId === m.id ? 'bg-[var(--color-muted)] font-medium' : 'hover:bg-[var(--color-muted)]'
                }`}
              >
                {m.name}
                <div className="font-mono text-xs text-[var(--color-muted-foreground)]">{m.key}</div>
              </button>
            ))}
            <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
              <Label>New menu</Label>
              <Input placeholder="key" value={newKey} onChange={(e) => setNewKey(e.target.value)} />
              <Input placeholder="name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <Button size="sm" onClick={() => createMenu.mutate()} disabled={createMenu.isPending}>
                Create
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Items</CardTitle>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    {
                      clientId: crypto.randomUUID(),
                      label: 'New item',
                      type: 'CUSTOM',
                      url: '/',
                      sortOrder: prev.length,
                      isVisible: true,
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
              <Button size="sm" onClick={() => saveItems.mutate()} disabled={!selectedId || saveItems.isPending}>
                Save
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={items.map((i) => i.clientId)} strategy={verticalListSortingStrategy}>
                <div className="space-y-2">
                  {items.map((item, index) => (
                    <SortableItem
                      key={item.clientId}
                      item={item}
                      onChange={(next) => {
                        const copy = [...items];
                        copy[index] = next;
                        setItems(copy);
                      }}
                      onRemove={() => setItems(items.filter((i) => i.clientId !== item.clientId))}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
