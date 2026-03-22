import { useCallback, useMemo, useState } from 'react';
import type { StoryNode } from '../model/storyNode';
import type { TreePath } from '../model/treePath';
import { getNodeAtPath } from '../model/treePath';

// Legacy export uses a tab between underscore and D in "txt_<tab> DI"
const TXT_TAB_DI = 'txt_\t DI';

const DATATYPE_LABEL: Record<string, string> = {
  txt_pb: '旁白',
  txt_DI: '对话',
  [TXT_TAB_DI]: '对话(主)',
  txt_IM: '内心',
  'type:selectBC': '分支',
  txt_GS: '选项标题',
};

function labelForDatatype(dt: unknown): string {
  if (typeof dt !== 'string') return '?';
  return DATATYPE_LABEL[dt] ?? dt;
}

function previewText(n: StoryNode): string {
  const t = n.txtvalue;
  const s = typeof t === 'string' ? t.replace(/\s+/g, ' ').trim() : '';
  if (s.length > 42) return s.slice(0, 42) + '…';
  return s || '(空)';
}

type Props = {
  roots: StoryNode[];
  selectedPath: TreePath | null;
  onSelect: (path: TreePath) => void;
};

function pathKey(path: TreePath): string {
  return path.join('-');
}

/** Visual indent only (capped); real depth is always shown in the badge. */
const BASE_PAD = 4;
const INDENT_PER_LEVEL = 6;
const MAX_VISUAL_DEPTH = 10;

function visualPaddingLeft(depth: number): number {
  return BASE_PAD + Math.min(depth, MAX_VISUAL_DEPTH) * INDENT_PER_LEVEL;
}

function rowTitle(path: TreePath, tier: number): string {
  return `第 ${tier} 层（根节点为第 1 层）\n路径索引: ${path.join(' › ')}\n左侧数字为真实层级；缩进仅作浅层示意，超过 ${MAX_VISUAL_DEPTH} 层不再加宽。`;
}

export function StoryTree({ roots, selectedPath, onSelect }: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggle = useCallback((key: string) => {
    setCollapsed((o) => ({ ...o, [key]: !o[key] }));
  }, []);

  const selectedKey = selectedPath ? pathKey(selectedPath) : '';

  const rows = useMemo(() => {
    const out: { path: TreePath; depth: number; node: StoryNode; hasKids: boolean }[] = [];
    const walk = (nodes: StoryNode[], prefix: TreePath, depth: number) => {
      nodes.forEach((node, i) => {
        const path = [...prefix, i] as TreePath;
        const hasKids = node.child.length > 0;
        out.push({ path, depth, node, hasKids });
        const k = pathKey(path);
        if (hasKids && !collapsed[k]) {
          walk(node.child, path, depth + 1);
        }
      });
    };
    walk(roots, [], 0);
    return out;
  }, [roots, collapsed]);

  return (
    <div className="story-tree">
      {roots.length > 0 ? (
        <p className="story-tree-legend">
          左侧灰底数字为<strong>真实层级</strong>（根节点为 1）；缩进只做浅层阶梯，深层以数字为准。
        </p>
      ) : null}
      {rows.map(({ path, depth, node, hasKids }) => {
        const k = pathKey(path);
        const isSel = k === selectedKey;
        const domid = node.domid;
        const domidStr = typeof domid === 'number' ? domid : '?';
        const tier = path.length;

        return (
          <div
            key={k}
            className={'story-tree-row' + (isSel ? ' story-tree-row--selected' : '')}
            style={{ paddingLeft: visualPaddingLeft(depth) }}
            title={rowTitle(path, tier)}
          >
            {hasKids ? (
              <button
                type="button"
                className="story-tree-toggle"
                aria-label="toggle"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(k);
                }}
              >
                {collapsed[k] ? '▸' : '▾'}
              </button>
            ) : (
              <span className="story-tree-toggle story-tree-toggle--spacer" />
            )}
            <span className="story-tree-tier">{tier}</span>
            <button
              type="button"
              className="story-tree-label"
              onClick={() => onSelect(path)}
            >
              <span className="story-tree-domid">#{domidStr}</span>
              <span className="story-tree-dt">{labelForDatatype(node.datatype)}</span>
              <span className="story-tree-preview">{previewText(node)}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function pathToLabel(roots: StoryNode[], path: TreePath | null): string {
  if (!path) return '';
  const n = getNodeAtPath(roots, path);
  if (!n) return path.join('.');
  return `#${n.domid} ${previewText(n)}`;
}
