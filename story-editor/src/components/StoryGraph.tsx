import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  Background,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  createEmptyNode,
  findNodeByDomId,
  nextDomId,
  type StoryNode,
} from '../model/storyNode';
import {
  gotoEdgeId,
  parseDomIdFromFlowId,
  parseGotoEdgeId,
  parseTreeEdgeId,
  reparentByDomId,
  treeEdgeId,
  updateNodeByDomId,
} from '../model/graphOps';
import type { TreePath } from '../model/treePath';
import {
  findPathToDomId,
  getNodeAtPath,
  insertChildAtPath,
} from '../model/treePath';
import { StoryFlowNode } from './StoryFlowNode';
import {
  StoryGraphEditContext,
  type FlowUiState,
} from './storyGraphContext';

const nodeTypes = { story: StoryFlowNode } as const;

/** Horizontal distance between adjacent sibling node centers (cards ~max 280px wide). */
const SIBLING_CENTER_GAP = 400;
/** Vertical distance from parent row to child row (extra room for expanded slots). */
const LEVEL_VERTICAL_GAP = 180;
/** Horizontal distance between root node centers. */
const ROOT_HORIZONTAL_GAP = 580;

function buildFlow(
  roots: StoryNode[],
  savedPositions: Record<string, { x: number; y: number }>,
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  const visit = (n: StoryNode, px: number, py: number, parentFlowId: string | null) => {
    const id = `domid-${n.domid}`;
    const pos = savedPositions[id] ?? { x: px, y: py };
    nodes.push({
      id,
      type: 'story',
      position: pos,
      data: {},
    });
    if (parentFlowId) {
      const pDom = parseDomIdFromFlowId(parentFlowId);
      const cDom = typeof n.domid === 'number' ? n.domid : null;
      if (pDom != null && cDom != null) {
        edges.push({
          id: treeEdgeId(pDom, cDom),
          source: parentFlowId,
          target: id,
          sourceHandle: 'tree-out',
          targetHandle: 'tree-in',
        });
      }
    }
    const count = n.child.length;
    n.child.forEach((c, i) => {
      const offset =
        count <= 1
          ? 0
          : (i - (count - 1) / 2) * SIBLING_CENTER_GAP;
      visit(c, px + offset, py + LEVEL_VERTICAL_GAP, id);
    });

    const gm = n.gotomainline;
    if (typeof gm === 'string' && /^\d+$/.test(gm)) {
      const tid = parseInt(gm, 10);
      const sDom = typeof n.domid === 'number' ? n.domid : null;
      if (sDom != null && findNodeByDomId(roots, tid)) {
        edges.push({
          id: gotoEdgeId(sDom, tid),
          source: id,
          target: `domid-${tid}`,
          sourceHandle: 'goto-out',
          targetHandle: 'goto-in',
          style: { strokeDasharray: '6 4' },
          label: 'goto',
        });
      }
    }
  };

  roots.forEach((r, i) => {
    visit(r, i * ROOT_HORIZONTAL_GAP, 0, null);
  });

  return { nodes, edges };
}

type Props = {
  roots: StoryNode[];
  onChangeRoots: Dispatch<SetStateAction<StoryNode[]>>;
  selectedPath: TreePath | null;
  onSelectPath: (path: TreePath | null) => void;
  savedPositions: Record<string, { x: number; y: number }>;
  onPositionsChange: (partial: Record<string, { x: number; y: number }>) => void;
};

function isValidConnection(e: Edge | Connection): boolean {
  if (!e.source || !e.target || e.source === e.target) return false;
  const sh = e.sourceHandle ?? null;
  const th = e.targetHandle ?? null;
  if (sh === 'tree-out' && th === 'tree-in') return true;
  if (sh === 'goto-out' && th === 'goto-in') return true;
  return false;
}

/** Expanded property panels should stack above neighbors; selected node above default. */
function flowNodeZIndex(
  nodeId: string,
  flowUi: FlowUiState,
  selDom: string | null,
): number {
  const dom = parseDomIdFromFlowId(nodeId);
  if (dom === null) return 1;
  const u = flowUi[dom];
  const expanded = u?.slotsOpen === true || u?.moreOpen === true;
  if (expanded) return 40;
  if (nodeId === selDom) return 20;
  return 1;
}

export function StoryGraph({
  roots,
  onChangeRoots,
  selectedPath,
  onSelectPath,
  savedPositions,
  onPositionsChange,
}: Props) {
  const [flowUi, setFlowUi] = useState<FlowUiState>({});

  const toggleSlotsOpen = useCallback((domid: number) => {
    setFlowUi((u) => ({
      ...u,
      [domid]: { ...u[domid], slotsOpen: !u[domid]?.slotsOpen },
    }));
  }, []);

  const toggleMoreOpen = useCallback((domid: number) => {
    setFlowUi((u) => ({
      ...u,
      [domid]: { ...u[domid], moreOpen: !u[domid]?.moreOpen },
    }));
  }, []);

  const onPatchDomId = useCallback(
    (domid: number, patch: Partial<StoryNode>) => {
      onChangeRoots((prev) => updateNodeByDomId(prev, domid, patch));
    },
    [onChangeRoots],
  );

  const onAddChild = useCallback(
    (parentDomid: number) => {
      const path = findPathToDomId(roots, parentDomid);
      if (!path) return;
      const parent = getNodeAtPath(roots, path);
      if (!parent) return;
      const insertIndex = parent.child.length;
      const newId = nextDomId(roots);
      const child = createEmptyNode(newId);
      const next = insertChildAtPath(roots, path, insertIndex, child);
      onChangeRoots(next);
      onSelectPath([...path, insertIndex]);
    },
    [roots, onChangeRoots, onSelectPath],
  );

  const ctxValue = useMemo(
    () => ({
      roots,
      onPatchDomId,
      onAddChild,
      ui: flowUi,
      toggleSlotsOpen,
      toggleMoreOpen,
    }),
    [roots, onPatchDomId, onAddChild, flowUi, toggleSlotsOpen, toggleMoreOpen],
  );

  const { nodes: n0, edges: e0 } = useMemo(
    () => buildFlow(roots, savedPositions),
    [roots, savedPositions],
  );
  const [nodes, setNodes, onNodesChange] = useNodesState(n0);
  const [edges, setEdges, onEdgesChange] = useEdgesState(e0);

  useEffect(() => {
    const { nodes: n, edges: e } = buildFlow(roots, savedPositions);
    setNodes(n);
    setEdges(e);
  }, [roots, savedPositions, setNodes, setEdges]);

  const onConnect = useCallback(
    (c: Connection) => {
      if (!isValidConnection(c)) return;
      const sourceDom = parseDomIdFromFlowId(c.source!);
      const targetDom = parseDomIdFromFlowId(c.target!);
      if (sourceDom == null || targetDom == null) return;

      if (c.sourceHandle === 'tree-out' && c.targetHandle === 'tree-in') {
        onChangeRoots((prev) => reparentByDomId(prev, targetDom, sourceDom));
        return;
      }
      if (c.sourceHandle === 'goto-out' && c.targetHandle === 'goto-in') {
        onChangeRoots((prev) =>
          updateNodeByDomId(prev, sourceDom, {
            gotomainline: String(targetDom),
          }),
        );
      }
    },
    [onChangeRoots],
  );

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      onChangeRoots((prev) => {
        let next = prev;
        for (const edge of deleted) {
          const tree = parseTreeEdgeId(edge.id);
          if (tree) {
            next = reparentByDomId(next, tree.childDom, null);
            continue;
          }
          const go = parseGotoEdgeId(edge.id);
          if (go) {
            next = updateNodeByDomId(next, go.sourceDom, { gotomainline: '' });
          }
        }
        return next;
      });
    },
    [onChangeRoots],
  );

  const onNodeClick = useCallback(
    (_: unknown, node: Node) => {
      const domid = parseDomIdFromFlowId(node.id);
      if (domid == null) return;
      const path = findPathToDomId(roots, domid);
      if (path) onSelectPath(path);
    },
    [roots, onSelectPath],
  );

  const onNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      onPositionsChange({
        [node.id]: { x: node.position.x, y: node.position.y },
      });
    },
    [onPositionsChange],
  );

  const selNode = selectedPath ? getNodeAtPath(roots, selectedPath) : undefined;
  const selDom =
    selNode && typeof selNode.domid === 'number' ? `domid-${selNode.domid}` : null;

  return (
    <StoryGraphEditContext.Provider value={ctxValue}>
      <div className="story-graph-wrap">
        <ReactFlow
          nodeTypes={nodeTypes as import('@xyflow/react').NodeTypes}
          nodes={nodes.map((n) => ({
            ...n,
            style: {
              ...n.style,
              zIndex: flowNodeZIndex(n.id, flowUi, selDom),
              ...(n.id === selDom
                ? { outline: '2px solid #3b82f6', borderRadius: 10 }
                : {}),
            },
          }))}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgesDelete={onEdgesDelete}
          onNodeClick={onNodeClick}
          onNodeDragStop={onNodeDragStop}
          isValidConnection={isValidConnection}
          elevateNodesOnSelect
          fitView
          fitViewOptions={{ padding: 0.25 }}
          minZoom={0.12}
          nodesConnectable
          edgesReconnectable={false}
          deleteKeyCode={['Backspace', 'Delete']}
        >
          <Background />
          <Controls />
          <MiniMap />
          <Panel position="top-left" className="flow-legend-panel nodrag nopan">
            <div className="flow-legend">
              <strong>连线</strong>
              <p>
                <span className="flow-legend-dot flow-legend-tree" /> 结构：父节点
                <b>底</b> → 子节点<b>顶</b>
              </p>
              <p>
                <span className="flow-legend-dot flow-legend-goto" /> 跳转：源节点
                <b>右</b> → 目标<b>左</b>（写入 gotomainline）
              </p>
              <p className="flow-legend-hint">选中边后按 Delete 可删除</p>
            </div>
          </Panel>
        </ReactFlow>
      </div>
    </StoryGraphEditContext.Provider>
  );
}
