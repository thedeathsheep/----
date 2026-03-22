import { Handle, Position, type NodeProps } from '@xyflow/react';
import { findNodeByDomId, type StoryNode } from '../model/storyNode';
import { DATATYPE_OPTIONS } from './datatypeOptions';
import { useStoryGraphEdit } from './storyGraphContext';
import { WhereEditor } from './WhereEditor';

function strField(n: StoryNode, key: string): string {
  const v = n[key];
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

export function StoryFlowNode(props: NodeProps) {
  const {
    roots,
    onPatchDomId,
    onAddChild,
    ui,
    toggleSlotsOpen,
    toggleMoreOpen,
  } = useStoryGraphEdit();
  const domid = parseInt(props.id.replace(/^domid-/, ''), 10);
  const node = Number.isFinite(domid) ? findNodeByDomId(roots, domid) : undefined;

  if (!node || typeof node.domid !== 'number') {
    return (
      <div className="flow-story-node flow-story-node--missing">
        <span>未知节点</span>
      </div>
    );
  }

  const id = node.domid;

  const slotsOpen = ui[id]?.slotsOpen === true;
  const moreOpen = ui[id]?.moreOpen === true;
  const dt = typeof node.datatype === 'string' ? node.datatype : '';
  const tv = strField(node, 'txtvalue');
  const preview = tv.replace(/\s+/g, ' ').trim().slice(0, 36) || '·';
  const isSelectBC = dt === 'type:selectBC';
  const dtVal = typeof node.datatype === 'string' ? node.datatype : 'txt_pb';
  const known = DATATYPE_OPTIONS.some((o) => o.value === dtVal);

  const patch = (p: Partial<StoryNode>) => onPatchDomId(id, p);

  return (
    <div className="flow-story-node">
      <Handle
        type="target"
        position={Position.Top}
        id="tree-in"
        className="flow-handle flow-handle-tree"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="goto-in"
        className="flow-handle flow-handle-goto"
      />

      <button
        type="button"
        className="flow-story-node-summary"
        onClick={() => toggleSlotsOpen(id)}
      >
        <span className="flow-story-domid">#{id}</span>
        <span className="flow-story-dt">{dt.slice(0, 14) || '?'}</span>
        <span className="flow-story-preview">{preview}</span>
        <span className="flow-story-chev">{slotsOpen ? '▼' : '▶'}</span>
      </button>

      {slotsOpen ? (
        <div className="flow-story-slots nodrag nopan" onPointerDown={(e) => e.stopPropagation()}>
          <div className="flow-field-row-pair">
            <label className="flow-field flow-field--inline">
              <span>domid</span>
              <input
                type="number"
                className="flow-input-tight"
                value={id}
                onChange={(e) =>
                  patch({ domid: parseInt(e.target.value, 10) || 0 })
                }
              />
            </label>
            <label className="flow-field flow-field--inline flow-field--fill">
              <span>type</span>
              <select
                value={dtVal}
                onChange={(e) => patch({ datatype: e.target.value })}
              >
                {!known ? <option value={dtVal}>{dtVal}</option> : null}
                {DATATYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flow-field flow-field--inline flow-field--top">
            <span>txtvalue</span>
            <textarea
              rows={3}
              className="flow-textarea-compact"
              value={strField(node, 'txtvalue')}
              onChange={(e) => patch({ txtvalue: e.target.value })}
            />
          </label>
          <label className="flow-field flow-field--inline">
            <span>goto</span>
            <input
              value={strField(node, 'gotomainline')}
              onChange={(e) => patch({ gotomainline: e.target.value })}
              placeholder="数字=同文件 domid"
            />
          </label>
          <p className="flow-story-meta">
            子 {node.child.length} · 结构：底→子顶 · 跳转：右→目标左
          </p>
          <button
            type="button"
            className="flow-story-add-child nodrag nopan"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onAddChild(id);
            }}
          >
            添加子节点
          </button>
          <button
            type="button"
            className="flow-story-more-toggle"
            onClick={() => toggleMoreOpen(id)}
          >
            {moreOpen ? '收起更多' : '更多字段…'}
          </button>
          {moreOpen ? (
            <div className="flow-story-more">
              <label className="flow-field flow-field--inline flow-field--top">
                <span>des</span>
                <textarea
                  rows={2}
                  className="flow-textarea-compact"
                  value={strField(node, 'txtvalue_des')}
                  onChange={(e) => patch({ txtvalue_des: e.target.value })}
                />
              </label>
              {isSelectBC ? (
                <div className="flow-field flow-field--where">
                  <span className="flow-field-where-label">where</span>
                  <WhereEditor
                    value={strField(node, 'where')}
                    onChange={(v) => patch({ where: v })}
                  />
                </div>
              ) : (
                <label className="flow-field flow-field--inline">
                  <span>where</span>
                  <input
                    value={strField(node, 'where')}
                    onChange={(e) => patch({ where: e.target.value })}
                  />
                </label>
              )}
              <div className="flow-meta-grid">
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
                  <label key={key} className="flow-field flow-field--inline">
                    <span title={key}>{key}</span>
                    <input
                      value={strField(node, key)}
                      onChange={(e) =>
                        patch({ [key]: e.target.value } as Partial<StoryNode>)
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <Handle
        type="source"
        position={Position.Bottom}
        id="tree-out"
        className="flow-handle flow-handle-tree"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="goto-out"
        className="flow-handle flow-handle-goto"
      />
    </div>
  );
}
