import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { StoryNode } from '../model/storyNode';
import type { TreePath } from '../model/treePath';
import { TXT_TAB_DI } from './datatypeOptions';

function shortLabel(n: StoryNode): string {
  const dt = n.datatype;
  const dts = typeof dt === 'string' ? dt : '';
  let kind = dts;
  if (dts === 'txt_pb') kind = '旁白';
  else if (dts === 'txt_DI') kind = '对话';
  else if (dts === TXT_TAB_DI) kind = '主';
  else if (dts === 'type:selectBC') kind = '分支';
  else if (dts === 'txt_GS') kind = '标题';
  const tv = typeof n.txtvalue === 'string' ? n.txtvalue.replace(/\s+/g, ' ').trim() : '';
  const clip = tv.length > 24 ? tv.slice(0, 24) + '…' : tv;
  return `#${n.domid} ${kind} ${clip || '·'}`;
}

function SortableRow({
  id,
  label,
  onSelect,
  selected,
}: {
  id: string;
  label: string;
  onSelect: () => void;
  selected: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={'child-sort-row' + (selected ? ' child-sort-row--selected' : '')}
    >
      <button type="button" className="child-sort-drag" {...attributes} {...listeners}>
        ⋮⋮
      </button>
      <button type="button" className="child-sort-label" onClick={onSelect}>
        {label}
      </button>
    </div>
  );
}

type Props = {
  parentPath: TreePath;
  children: StoryNode[];
  selectedPath: TreePath | null;
  onReorder: (parentPath: TreePath, fromIndex: number, toIndex: number) => void;
  onSelectChild: (index: number) => void;
};

export function ChildSortableList({
  parentPath,
  children,
  selectedPath,
  onReorder,
  onSelectChild,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ids = children.map((_, i) => `${parentPath.join('-')}-c-${i}`);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(parentPath, oldIndex, newIndex);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="child-sort-list">
          {children.map((c, i) => {
            const childPath = [...parentPath, i] as TreePath;
            const sel =
              selectedPath &&
              selectedPath.length === childPath.length &&
              selectedPath.every((v, j) => v === childPath[j]);
            return (
              <SortableRow
                key={ids[i]}
                id={ids[i]!}
                label={shortLabel(c)}
                selected={!!sel}
                onSelect={() => onSelectChild(i)}
              />
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
}
