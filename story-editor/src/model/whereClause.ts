/** Legacy `where` on type:selectBC: JSON string of condition rows. */

export type WhereRow = {
  con: string;
  tag: string;
  value: string;
};

export function parseWhereString(where: string): WhereRow[] | null {
  const s = where.trim();
  if (!s) return [];
  try {
    const data: unknown = JSON.parse(s);
    if (!Array.isArray(data)) return null;
    return data.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        con: String(r.con ?? ''),
        tag: String(r.tag ?? ''),
        value: String(r.value ?? ''),
      };
    });
  } catch {
    return null;
  }
}

export function stringifyWhereRows(rows: WhereRow[]): string {
  return JSON.stringify(rows);
}
