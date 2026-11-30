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
import { GripVertical, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { blockFieldMap, knownBlockTypes, type FieldDef } from './block-fields';

export type EditorBlock = {
  clientId: string;
  id?: string;
  type: string;
  data: Record<string, unknown>;
  isVisible: boolean;
};

function SortableBlock({
  block,
  onChange,
  onRemove,
}: {
  block: EditorBlock;
  onChange: (next: EditorBlock) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.clientId,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
  };
  const fields = blockFieldMap[block.type] ?? [
    { name: 'payload', label: 'Data JSON', kind: 'json' as const },
  ];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          className="cursor-grab rounded-md p-1 text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <Select
          className="max-w-[200px]"
          value={block.type}
          onChange={(e) => onChange({ ...block, type: e.target.value })}
        >
          {knownBlockTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
        <div className="ml-auto">
          <Button type="button" variant="ghost" size="icon" onClick={onRemove}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {fields.map((field) => (
          <FieldControl
            key={field.name}
            field={field}
            value={block.data[field.name]}
            onChange={(value) =>
              onChange({
                ...block,
                data: { ...block.data, [field.name]: value },
              })
            }
          />
        ))}
      </div>
    </div>
  );
}

function FieldControl({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const fullWidth = field.kind === 'textarea' || field.kind === 'json';
  return (
    <div className={fullWidth ? 'md:col-span-2 space-y-1.5' : 'space-y-1.5'}>
      <Label>{field.label}</Label>
      {field.kind === 'textarea' ? (
        <Textarea
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.kind === 'json' ? (
        <>
          <Textarea
            className="font-mono text-xs"
            value={
              typeof value === 'string'
                ? value
                : JSON.stringify(value ?? (field.name === 'items' || field.name === 'columns' ? [] : {}), null, 2)
            }
            onChange={(e) => {
              try {
                onChange(JSON.parse(e.target.value || 'null'));
              } catch {
                onChange(e.target.value);
              }
            }}
          />
          {'hint' in field && field.hint ? (
            <p className="text-xs text-[var(--color-muted-foreground)]">{field.hint}</p>
          ) : null}
        </>
      ) : field.kind === 'enum' ? (
        <Select value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      ) : field.kind === 'boolean' ? (
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
      ) : field.kind === 'number' ? (
        <Input
          type="number"
          value={value === undefined || value === null ? '' : String(value)}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
        />
      ) : (
        <Input
          value={value === undefined || value === null ? '' : String(value)}
          onChange={(e) => onChange(e.target.value || undefined)}
        />
      )}
    </div>
  );
}

export function BlockListEditor({
  blocks,
  onChange,
}: {
  blocks: EditorBlock[];
  onChange: (blocks: EditorBlock[]) => void;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = blocks.findIndex((b) => b.clientId === active.id);
    const newIndex = blocks.findIndex((b) => b.clientId === over.id);
    onChange(arrayMove(blocks, oldIndex, newIndex));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={blocks.map((b) => b.clientId)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3">
          {blocks.map((block, index) => (
            <SortableBlock
              key={block.clientId}
              block={block}
              onChange={(next) => {
                const copy = [...blocks];
                copy[index] = next;
                onChange(copy);
              }}
              onRemove={() => onChange(blocks.filter((b) => b.clientId !== block.clientId))}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
