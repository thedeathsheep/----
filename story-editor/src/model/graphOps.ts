import type { StoryNode } from './storyNode';
import {
  findPathToDomId,
  getNodeAtPath,
  insertChildAtPath,
  removeAtPath,
  replaceNodeAtPath,
  type TreePath,
} from './treePath';

function collectDomIdsInSubtree(n: StoryNode): Set<number> {
  const s = new Set<number>();
  const w = (x: StoryNode) => {
    if (typeof x.domid === 'number') s.add(x.domid);
    for (const c of x.child) w(c);
  };
  w(n);
  return s;
}

export function detachSubtreeAtPath(
  roots: StoryNode[],
  path: TreePath,
): { roots: StoryNode[]; subtree: StoryNode | null } {
  const subtree = getNodeAtPath(roots, path);
  if (!subtree) return { roots, subtree: null };
  return { roots: removeAtPath(roots, path), subtree };
}

export function insertSubtreeUnderParent(
  roots: StoryNode[],
  parentDomId: number | null,
  subtree: StoryNode,
  insertIndex?: number,
): StoryNode[] {
  if (parentDomId === null) {
    const next = [...roots];
    const idx = Math.min(insertIndex ?? next.length, next.length);
    next.splice(idx, 0, subtree);
    return next;
  }
  const parentPath = findPathToDomId(roots, parentDomId);
  if (!parentPath) return roots;
  const parent = getNodeAtPath(roots, parentPath);
  if (!parent) return roots;
  const idx = Math.min(insertIndex ?? parent.child.length, parent.child.length);
  return insertChildAtPath(roots, parentPath, idx, subtree);
}

export function reparentByDomId(
  roots: StoryNode[],
  childDomId: number,
  newParentDomId: number | null,
): StoryNode[] {
  if (newParentDomId !== null && newParentDomId === childDomId) return roots;
  const childPath = findPathToDomId(roots, childDomId);
  if (!childPath) return roots;
  const subtree = getNodeAtPath(roots, childPath);
  if (!subtree) return roots;

  if (newParentDomId !== null) {
    const desc = collectDomIdsInSubtree(subtree);
    if (desc.has(newParentDomId)) return roots;
  }

  const { roots: r1, subtree: detached } = detachSubtreeAtPath(roots, childPath);
  if (!detached) return roots;
  return insertSubtreeUnderParent(r1, newParentDomId, detached);
}

export function updateNodeByDomId(
  roots: StoryNode[],
  domid: number,
  patch: Partial<StoryNode>,
): StoryNode[] {
  const path = findPathToDomId(roots, domid);
  if (!path) return roots;
  const node = getNodeAtPath(roots, path);
  if (!node) return roots;
  const next: StoryNode = {
    ...node,
    ...patch,
    child: 'child' in patch ? ((patch.child as StoryNode[]) ?? []) : node.child,
  };
  return replaceNodeAtPath(roots, path, next);
}

export function parseDomIdFromFlowId(id: string): number | null {
  const m = /^domid-(\d+)$/.exec(id);
  if (!m) return null;
  return parseInt(m[1]!, 10);
}

export function treeEdgeId(parentDom: number, childDom: number): string {
  return `tree__${parentDom}__${childDom}`;
}

export function gotoEdgeId(sourceDom: number, targetDom: number): string {
  return `goto__${sourceDom}__${targetDom}`;
}

export function parseTreeEdgeId(
  id: string,
): { parentDom: number; childDom: number } | null {
  const m = /^tree__(\d+)__(\d+)$/.exec(id);
  if (!m) return null;
  return { parentDom: parseInt(m[1]!, 10), childDom: parseInt(m[2]!, 10) };
}

export function parseGotoEdgeId(
  id: string,
): { sourceDom: number; targetDom: number } | null {
  const m = /^goto__(\d+)__(\d+)$/.exec(id);
  if (!m) return null;
  return { sourceDom: parseInt(m[1]!, 10), targetDom: parseInt(m[2]!, 10) };
}
