'use client';

import { useMutation, useQuery } from '@apollo/client';
import {
  closestCorners,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarDays, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DealDialog } from '@/components/DealDialog';
import { Avatar, ErrorNote, PageHeader, Spinner } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { daysUntil, money, moneyShort, shortDate, STAGES } from '@/lib/format';
import { DEALS, MOVE_DEAL } from '@/lib/operations';
import type { Deal, DealStage } from '@/lib/types';

type Columns = Record<DealStage, Deal[]>;

function toColumns(deals: Deal[]): Columns {
  const cols = Object.fromEntries(STAGES.map((s) => [s.id, [] as Deal[]])) as Columns;
  [...deals].sort((a, b) => a.position - b.position).forEach((d) => cols[d.stage].push(d));
  return cols;
}

export default function PipelinePage() {
  const { data, loading, error, refetch } = useQuery<{ deals: Deal[] }>(DEALS);
  const [moveDeal] = useMutation(MOVE_DEAL, { refetchQueries: ['Dashboard'] });
  const [columns, setColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<DealStage | null>(null);
  const [moveError, setMoveError] = useState('');
  const [dialog, setDialog] = useState<{ open: boolean; deal?: Deal | null; stage?: DealStage }>({ open: false });

  // Sync local board with server data (but not mid-drag).
  useEffect(() => {
    if (data && !activeId) setColumns(toColumns(data.deals));
  }, [data, activeId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findStage = (id: string, cols: Columns): DealStage | undefined =>
    (STAGES.find((s) => s.id === id)?.id as DealStage | undefined) ??
    (Object.keys(cols) as DealStage[]).find((k) => cols[k].some((d) => d.id === id));

  const activeDeal = useMemo(
    () => (columns && activeId ? Object.values(columns).flat().find((d) => d.id === activeId) : undefined),
    [columns, activeId],
  );

  function onDragStart(e: DragStartEvent) {
    setMoveError('');
    setActiveId(String(e.active.id));
    if (columns) setDragFrom(findStage(String(e.active.id), columns) ?? null);
  }

  // Move the card between columns live while dragging.
  function onDragOver(e: DragOverEvent) {
    const { active, over } = e;
    if (!over || !columns) return;
    const from = findStage(String(active.id), columns);
    const to = findStage(String(over.id), columns);
    if (!from || !to || from === to) return;
    setColumns((prev) => {
      if (!prev) return prev;
      const moving = prev[from].find((d) => d.id === active.id)!;
      const overIndex = prev[to].findIndex((d) => d.id === over.id);
      const index = overIndex >= 0 ? overIndex : prev[to].length;
      const target = [...prev[to]];
      target.splice(index, 0, { ...moving, stage: to });
      return { ...prev, [from]: prev[from].filter((d) => d.id !== active.id), [to]: target };
    });
  }

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    const id = String(active.id);
    setActiveId(null);
    if (!over || !columns) return;
    const stage = findStage(id, columns);
    if (!stage) return;

    let col = columns[stage];
    const oldIndex = col.findIndex((d) => d.id === id);
    const overIndex = col.findIndex((d) => d.id === over.id);
    const newIndex = overIndex >= 0 ? overIndex : col.length - 1;
    if (oldIndex !== newIndex) {
      col = [...col];
      const [moved] = col.splice(oldIndex, 1);
      col.splice(newIndex, 0, moved);
      setColumns({ ...columns, [stage]: col });
    }
    if (stage === dragFrom && oldIndex === newIndex) return;

    try {
      await moveDeal({ variables: { input: { id, stage, position: newIndex } } });
    } catch (err) {
      setMoveError(errorMessage(err));
      refetch();
    }
  }

  if (loading && !columns) return <Spinner />;
  if (error && !columns) return <ErrorNote message={errorMessage(error)} />;

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Drag deals between stages. Moving a deal to Won or Lost closes it."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setDialog({ open: true, stage: 'LEAD' })}>
            <Plus className="size-4" aria-hidden /> New deal
          </button>
        }
      />
      <ErrorNote message={moveError} />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null);
          if (data) setColumns(toColumns(data.deals));
        }}
      >
        <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8">
          {columns &&
            STAGES.map((s) => (
              <Column
                key={s.id}
                stage={s}
                deals={columns[s.id]}
                onOpen={(deal) => setDialog({ open: true, deal })}
                onAdd={() => setDialog({ open: true, stage: s.id })}
              />
            ))}
        </div>
        <DragOverlay>{activeDeal ? <DealCard deal={activeDeal} dragging /> : null}</DragOverlay>
      </DndContext>

      <DealDialog
        open={dialog.open}
        deal={dialog.deal}
        defaultStage={dialog.stage}
        onClose={() => setDialog({ open: false })}
      />
    </>
  );
}

function Column({
  stage,
  deals,
  onOpen,
  onAdd,
}: {
  stage: (typeof STAGES)[number];
  deals: Deal[];
  onOpen: (d: Deal) => void;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  const total = deals.reduce((sum, d) => sum + d.value, 0);

  return (
    <section
      aria-label={`${stage.label} column`}
      className={`flex w-64 shrink-0 flex-col rounded-lg border bg-surface/60 transition-colors ${isOver ? 'border-line-strong bg-surface' : 'border-line'}`}
    >
      <header className="rounded-t-lg border-t-4 px-3 pt-3 pb-2" style={{ borderTopColor: stage.color }}>
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold">{stage.label}</h2>
          <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-ink-soft tabular-nums">{deals.length}</span>
        </div>
        <p className="text-sm text-ink-faint tabular-nums">{moneyShort(total)}</p>
      </header>
      <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex min-h-24 flex-1 flex-col gap-2 p-2">
          {deals.map((deal) => (
            <SortableDeal key={deal.id} deal={deal} onOpen={onOpen} />
          ))}
          {deals.length === 0 && <p className="px-2 py-6 text-center text-xs text-ink-faint">Drop a deal here</p>}
        </div>
      </SortableContext>
      <button type="button" onClick={onAdd} className="btn btn-ghost m-2 mt-0 justify-start text-xs">
        <Plus className="size-3.5" aria-hidden /> Add to {stage.label}
      </button>
    </section>
  );
}

function SortableDeal({ deal, onOpen }: { deal: Deal; onOpen: (d: Deal) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? 'opacity-30' : ''}
      {...attributes}
      {...listeners}
      aria-roledescription="Draggable deal"
      onClick={() => onOpen(deal)}
      onKeyDown={(e) => {
        listeners?.onKeyDown?.(e);
        if (e.key === 'Enter') onOpen(deal);
      }}
    >
      <DealCard deal={deal} />
    </div>
  );
}

function DealCard({ deal, dragging = false }: { deal: Deal; dragging?: boolean }) {
  const closing = deal.expectedCloseDate && !deal.closedAt ? daysUntil(deal.expectedCloseDate) : null;
  return (
    <article
      className={`cursor-grab rounded-md border border-line bg-surface p-3 text-left active:cursor-grabbing ${
        dragging ? 'rotate-1 shadow-xl ring-2 ring-primary/30' : 'hover:border-line-strong'
      }`}
    >
      <p className="text-sm font-semibold leading-snug">{deal.title}</p>
      <p className="mt-0.5 truncate text-xs text-ink-soft">{deal.client.company ?? deal.client.name}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="font-display text-base font-semibold tabular-nums">{money(deal.value)}</span>
        <div className="flex items-center gap-2">
          {closing !== null && (
            <span className={`inline-flex items-center gap-1 text-xs ${closing < 0 ? 'font-semibold text-danger' : 'text-ink-faint'}`}>
              <CalendarDays className="size-3" aria-hidden />
              {shortDate(deal.expectedCloseDate)}
            </span>
          )}
          {deal.owner && <Avatar name={deal.owner.name} size="sm" />}
        </div>
      </div>
    </article>
  );
}
