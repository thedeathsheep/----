import type { StoryNode } from '../model/storyNode';
import { createEmptyNode, nextDomId } from '../model/storyNode';
import type { TreePath } from '../model/treePath';
import {
  findPathToDomId,
  getNodeAtPath,
  getParentPath,
  insertChildAtPath,
  moveChild,
  removeAtPath,
  replaceNodeAtPath,
} from '../model/treePath';
import { ChildSortableList } from './ChildSortableList';
import { DATATYPE_OPTIONS } from './datatypeOptions';
import { WhereEditor } from './WhereEditor';

function strField(n: StoryNode, key: string): string {
  const v = n[key];
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

function numField(n: StoryNode, key: string): number {
  const v = n.domid;
  if (key !== 'domid') return 0;
  return typeof v === 'number' ? v : 0;
}

type Props = {
  roots: StoryNode[];
  selectedPath: TreePath | null;
  onChangeRoots: (next: StoryNode[]) => void;
  onSelectPath: (path: TreePath | null) => void;
};

export function NodeInspector({
  roots,
  selectedPath,
  onChangeRoots,
  onSelectPath,
}: Props) {
  const node = selectedPath ? getNodeAtPath(roots, selectedPath) : undefined;

  const patchNode = (path: TreePath, patch: Partial<StoryNode>) => {
    const cur = getNodeAtPath(roots, path);
    if (!cur) return;
    const next = { ...cur, ...patch };
    onChangeRoots(replaceNodeAtPath(roots, path, next));
  };

  const setField = (key: string, value: string | number) => {
    if (!selectedPath || !node) return;
    patchNode(selectedPath, { [key]: value } as Partial<StoryNode>);
  };

  if (!selectedPath || !node) {
    return (
      <div className="inspector inspector--empty">
        <p>在左侧树中选择一个节点</p>
      </div>
    );
  }

  const parentPath = getParentPath(selectedPath);
  const isSelectBC = node.datatype === 'type:selectBC';
  const branchHint =
    node.child.length > 1
      ? `此节点有 ${node.child.length} 条子线（分支或并行选项）`
      : node.child.length === 1
        ? '单子节点：线性接续'
        : '叶节点（无子）';

  return (
    <div className="inspector">
      <div className="inspector-path">路径: {selectedPath.join(' → ')}</div>
      {isSelectBC ? (
        <p className="inspector-branch-hint">
          分支点：每个直接子节点是一条选项线。{branchHint}
        </p>
      ) : (
        <p className="inspector-meta">{branchHint}</p>
      )}

      <label className="field">
        <span>domid</span>
        <input
          type="number"
          value={numField(node, 'domid')}
          onChange={(e) => setField('domid', parseInt(e.target.value, 10) || 0)}
        />
      </label>

      <label className="field">
        <span>datatype</span>
        <select
          value={
            typeof node.datatype === 'string' ? node.datatype : 'txt_pb'
          }
          onChange={(e) => setField('datatype', e.target.value)}
        >
          {(() => {
            const dtVal =
              typeof node.datatype === 'string' ? node.datatype : 'txt_pb';
            const known = DATATYPE_OPTIONS.some((o) => o.value === dtVal);
            return (
              <>
                {!known ? <option value={dtVal}>{dtVal}</option> : null}
                {DATATYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </>
            );
          })()}
        </select>
      </label>

      <label className="field">
        <span>txtvalue</span>
        <textarea
          rows={6}
          value={strField(node, 'txtvalue')}
          onChange={(e) => setField('txtvalue', e.target.value)}
        />
      </label>

      <label className="field">
        <span>txtvalue_des</span>
        <textarea
          rows={2}
          value={strField(node, 'txtvalue_des')}
          onChange={(e) => setField('txtvalue_des', e.target.value)}
        />
      </label>

      <label className="field">
        <span>gotomainline</span>
        <input
          value={strField(node, 'gotomainline')}
          onChange={(e) => setField('gotomainline', e.target.value)}
          placeholder="空=顺接；数字=同文件 domid；其它=跨场景标识"
        />
      </label>

      {isSelectBC ? (
        <div className="field">
          <span>where（条件 JSON）</span>
          <WhereEditor
            value={strField(node, 'where')}
            onChange={(v) => setField('where', v)}
          />
        </div>
      ) : (
        <label className="field">
          <span>where</span>
          <input
            value={strField(node, 'where')}
            onChange={(e) => setField('where', e.target.value)}
          />
        </label>
      )}

      {(
        [
          'tag',
          'day',
          'end',
          'pic',
          'branch',
          'musictype',
          'music',
          'gotoSel',
        ] as const
      ).map((key) => (
        <label key={key} className="field field--compact">
          <span>{key}</span>
          <input value={strField(node, key)} onChange={(e) => setField(key, e.target.value)} />
        </label>
      ))}

      <div className="inspector-actions">
        <button
          type="button"
          onClick={() => {
            const id = nextDomId(roots);
            const child = createEmptyNode(id);
            const next = insertChildAtPath(roots, selectedPath, node.child.length, child);
            onChangeRoots(next);
            onSelectPath([...selectedPath, node.child.length]);
          }}
        >
          添加子节点
        </button>
        <button
          type="button"
          onClick={() => {
            if (!parentPath) return;
            const id = nextDomId(roots);
            const sibling = createEmptyNode(id);
            const idx = selectedPath[selectedPath.length - 1]! + 1;
            const next = insertChildAtPath(roots, parentPath, idx, sibling);
            onChangeRoots(next);
            onSelectPath([...parentPath, idx]);
          }}
          disabled={!parentPath}
        >
          下方插入兄弟节点
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={() => {
            if (!confirm('删除此节点及其子树？')) return;
            const next = removeAtPath(roots, selectedPath);
            onChangeRoots(next);
            if (parentPath) onSelectPath(parentPath);
            else onSelectPath(next.length ? [0] : null);
          }}
        >
          删除节点
        </button>
      </div>

      {node.child.length > 0 ? (
        <div className="inspector-children">
          <h4>子节点（拖拽排序）</h4>
          <ChildSortableList
            parentPath={selectedPath}
            children={node.child}
            selectedPath={selectedPath}
            onReorder={(pp, from, to) => {
              const sel = getNodeAtPath(roots, selectedPath);
              const selDom =
                sel && typeof sel.domid === 'number' ? sel.domid : null;
              const next = moveChild(roots, pp, from, to);
              onChangeRoots(next);
              if (selDom != null) {
                const np = findPathToDomId(next, selDom);
                if (np) onSelectPath(np);
              }
            }}
            onSelectChild={(i) => onSelectPath([...selectedPath, i])}
          />
        </div>
      ) : null}
    </div>
  );
}
