/** Raw story node: preserves unknown keys for round-trip with legacy JSON. */

export type StoryNode = Record<string, unknown> & {
  child: StoryNode[];
};

const DEFAULT_KEYS: Record<string, string | number | StoryNode[]> = {
  domid: 0,
  datatype: 'txt_pb',
  txtvalue: '',
  txtvalue_des: '',
  gotomainline: '',
  where: '',
  tag: '',
  day: '',
  end: '',
  pic: '',
  branch: '',
  musictype: '',
  music: '',
  gotoSel: '',
  child: [],
};

export function ensureStoryNode(raw: unknown): StoryNode {
  const o =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? { ...(raw as Record<string, unknown>) }
      : {};
  const childRaw = o.child;
  const child = Array.isArray(childRaw)
    ? childRaw.map((c) => ensureStoryNode(c))
    : [];
  return { ...o, child };
}

export function createEmptyNode(nextDomid: number): StoryNode {
  return ensureStoryNode({
    ...DEFAULT_KEYS,
    domid: nextDomid,
    child: [],
  });
}

export function maxDomId(nodes: StoryNode[]): number {
  let m = 0;
  const walk = (n: StoryNode) => {
    const d = n.domid;
    if (typeof d === 'number' && Number.isFinite(d)) m = Math.max(m, d);
    for (const c of n.child) walk(c);
  };
  for (const r of nodes) walk(r);
  return m;
}

export function nextDomId(roots: StoryNode[]): number {
  return maxDomId(roots) + 1;
}

export function parseStoryJson(text: string): { hadBom: boolean; roots: StoryNode[] } {
  let hadBom = false;
  let t = text;
  if (t.length > 0 && t.charCodeAt(0) === 0xfeff) {
    hadBom = true;
    t = t.slice(1);
  }
  const data: unknown = JSON.parse(t);
  if (!Array.isArray(data)) {
    throw new Error('Root JSON must be an array of nodes');
  }
  return { hadBom, roots: data.map((item) => ensureStoryNode(item)) };
}

export type SerializeOptions = {
  pretty?: boolean;
  bom?: boolean;
};

export function stringifyStoryJson(roots: StoryNode[], opts: SerializeOptions): string {
  const space = opts.pretty ? 2 : undefined;
  const serialized = roots.map((n) => serializeNode(n));
  let json = JSON.stringify(serialized, null, space);
  if (opts.bom) json = '\ufeff' + json;
  return json;
}

function serializeNode(node: StoryNode): unknown {
  const { child, ...rest } = node;
  return {
    ...rest,
    child: child.map((c) => serializeNode(c)),
  };
}

export function collectDomIds(roots: StoryNode[]): Set<number> {
  const set = new Set<number>();
  const walk = (n: StoryNode) => {
    const d = n.domid;
    if (typeof d === 'number' && Number.isFinite(d)) set.add(d);
    for (const c of n.child) walk(c);
  };
  for (const r of roots) walk(r);
  return set;
}

export function findNodeByDomId(roots: StoryNode[], domid: number): StoryNode | undefined {
  for (const r of roots) {
    const f = walkFind(r, domid);
    if (f) return f;
  }
  return undefined;
}

function walkFind(n: StoryNode, domid: number): StoryNode | undefined {
  if (n.domid === domid) return n;
  for (const c of n.child) {
    const f = walkFind(c, domid);
    if (f) return f;
  }
  return undefined;
}
