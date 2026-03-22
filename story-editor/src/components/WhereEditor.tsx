import { useMemo, useState } from 'react';
import { parseWhereString, stringifyWhereRows, type WhereRow } from '../model/whereClause';

type Props = {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
};

export function WhereEditor({ value, onChange, disabled }: Props) {
  const [rawMode, setRawMode] = useState(false);
  const parsed = useMemo(() => parseWhereString(value), [value]);
  const invalid = parsed === null && value.trim() !== '';

  if (rawMode || invalid) {
    return (
      <div className="where-editor">
        <div className="where-editor-toolbar">
          <button
            type="button"
            disabled={disabled || invalid}
            onClick={() => setRawMode(false)}
          >
            表格
          </button>
          <span className="where-editor-hint">原始 JSON 字符串</span>
        </div>
        <textarea
          className="where-editor-raw"
          rows={5}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {invalid ? <p className="where-editor-error">无法解析为 JSON 数组，请修正或保持原文</p> : null}
      </div>
    );
  }

  const rows = parsed ?? [];

  const setRows = (next: WhereRow[]) => {
    onChange(stringifyWhereRows(next));
  };

  return (
    <div className="where-editor">
      <div className="where-editor-toolbar">
        <button type="button" disabled={disabled} onClick={() => setRawMode(true)}>
          原文
        </button>
        <span className="where-editor-hint">条件行（与旧工具 where 一致）</span>
      </div>
      <table className="where-table">
        <thead>
          <tr>
            <th>con</th>
            <th>tag</th>
            <th>value</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              <td>
                <input
                  disabled={disabled}
                  value={row.con}
                  onChange={(e) => {
                    const n = [...rows];
                    n[i] = { ...n[i]!, con: e.target.value };
                    setRows(n);
                  }}
                />
              </td>
              <td>
                <input
                  disabled={disabled}
                  value={row.tag}
                  onChange={(e) => {
                    const n = [...rows];
                    n[i] = { ...n[i]!, tag: e.target.value };
                    setRows(n);
                  }}
                />
              </td>
              <td>
                <input
                  disabled={disabled}
                  value={row.value}
                  onChange={(e) => {
                    const n = [...rows];
                    n[i] = { ...n[i]!, value: e.target.value };
                    setRows(n);
                  }}
                />
              </td>
              <td>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setRows(rows.filter((_, j) => j !== i))}
                >
                  删
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        className="where-add-row"
        disabled={disabled}
        onClick={() => setRows([...rows, { con: '', tag: '', value: '' }])}
      >
        添加行
      </button>
    </div>
  );
}
