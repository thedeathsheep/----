import type { StoryNode } from './storyNode';

/** Path from root array index down: [rootIndex, childIndex, ...] */
export type TreePath = readonly number[];

export function getNodeAtPath(roots: StoryNode[], path: TreePath): StoryNode | undefined {
  if (path.length === 0) return undefined;
  let current: StoryNode | undefined = roots[path[0]!];
  if (!current) return undefined;
  for (let i = 1; i < path.length; i++) {
    const idx = path[i]!;
    const kids: StoryNode[] = current.child;
    current = kids[idx];
    if (!current) return undefined;
  }
  return current;
}

export function getParentPath(path: TreePath): TreePath | null {
  if (path.length <= 1) return null;
  return path.slice(0, -1);
}

export function replaceNodeAtPath(
  roots: StoryNode[],
  path: TreePath,
  next: StoryNode,
): StoryNode[] {
  if (path.length === 0) return roots;
  const head = path[0]!;
  if (path.length === 1) {
    return roots.map((n, i) => (i === head ? next : n));
  }
  return roots.map((n, i) =>
    i === head
      ? {
          ...n,
          child: replaceNodeAtPath(n.child, path.slice(1), next),
        }
      : n,
  );
}

export function updateNodeAtPath(
  roots: StoryNode[],
  path: TreePath,
  fn: (n: StoryNode) => StoryNode,
): StoryNode[] {
  const node = getNodeAtPath(roots, path);
  if (!node) return roots;
  return replaceNodeAtPath(roots, path, fn(node));
}

export function insertChildAtPath(
  roots: StoryNode[],
  parentPath: TreePath,
  index: number,
  child: StoryNode,
): StoryNode[] {
  if (parentPath.length === 0) {
    const next = [...roots];
    next.splice(index, 0, child);
    return next;
  }
  const parent = getNodeAtPath(roots, parentPath);
  if (!parent) return roots;
  const kids = [...parent.child];
  kids.splice(index, 0, child);
  const updatedParent = { ...parent, child: kids };
  return replaceNodeAtPath(roots, parentPath, updatedParent);
}

export function removeAtPath(roots: StoryNode[], path: TreePath): StoryNode[] {
  if (path.length === 0) return roots;
  if (path.length === 1) {
    return roots.filter((_, i) => i !== path[0]);
  }
  const parentPath = path.slice(0, -1);
  const idx = path[path.length - 1]!;
  const parent = getNodeAtPath(roots, parentPath);
  if (!parent) return roots;
  const kids = parent.child.filter((_, i) => i !== idx);
  return replaceNodeAtPath(roots, parentPath, { ...parent, child: kids });
}

export function findPathToDomId(roots: StoryNode[], domid: number): TreePath | null {
  const walk = (nodes: StoryNode[], prefix: TreePath): TreePath | null => {
    for (let i = 0; i < nodes.length; i++) {
      const p = [...prefix, i] as TreePath;
      if (nodes[i]!.domid === domid) return p;
      const inner = walk(nodes[i]!.child, p);
      if (inner) return inner;
    }
    return null;
  };
  return walk(roots, []);
}

export function moveChild(
  roots: StoryNode[],
  parentPath: TreePath,
  fromIndex: number,
  toIndex: number,
): StoryNode[] {
  const parent = getNodeAtPath(roots, parentPath);
  if (!parent) return roots;
  const kids = [...parent.child];
  if (fromIndex < 0 || fromIndex >= kids.length) return roots;
  const [item] = kids.splice(fromIndex, 1);
  if (!item) return roots;
  const clamped = Math.max(0, Math.min(toIndex, kids.length));
  kids.splice(clamped, 0, item);
  return replaceNodeAtPath(roots, parentPath, { ...parent, child: kids });
}
