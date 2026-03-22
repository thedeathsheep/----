import { useEffect, useState } from 'react';
import { findNodeByDomId, type StoryNode } from '../model/storyNode';

type Props = {
  roots: StoryNode[];
};

function lineLabel(n: StoryNode, index: number): string {
  const t = typeof n.txtvalue === 'string' ? n.txtvalue.replace(/\s+/g, ' ').trim() : '';
  if (t) return t.length > 100 ? t.slice(0, 100) + '…' : t;
  return `支线 ${index + 1}`;
}

export function PreviewPlayer({ roots }: Props) {
  const [current, setCurrent] = useState<StoryNode | null>(null);

  useEffect(() => {
    setCurrent(roots[0] ?? null);
  }, [roots]);

  const reset = () => setCurrent(roots[0] ?? null);

  if (roots.length === 0) {
    return <p className="preview-empty">当前文件无节点</p>;
  }
  if (!current) {
    return (
      <button type="button" className="preview-start" onClick={reset}>
        开始预览
      </button>
    );
  }

  const kids = current.child;
  const multi = kids.length > 1;
  const single = kids.length === 1;
  const line = typeof current.txtvalue === 'string' ? current.txtvalue : '';
  const gm = current.gotomainline;
  const gmStr = typeof gm === 'string' ? gm.trim() : '';

  const applyGoto = () => {
    if (!/^\d+$/.test(gmStr)) return;
    const t = findNodeByDomId(roots, parseInt(gmStr, 10));
    if (t) setCurrent(t);
  };

  return (
    <div className="preview-player">
      <div className="preview-toolbar">
        <button type="button" onClick={reset}>
          重头
        </button>
        <span className="preview-meta">
          domid {typeof current.domid === 'number' ? current.domid : '?'} ·{' '}
          {String(current.datatype)}
        </span>
      </div>
      <article className="preview-line">{line || '（无 txtvalue）'}</article>
      {multi ? (
        <div className="preview-choices">
          {kids.map((c, i) => (
            <button key={i} type="button" onClick={() => setCurrent(c)}>
              {lineLabel(c, i)}
            </button>
          ))}
        </div>
      ) : null}
      {single ? (
        <button type="button" className="preview-next" onClick={() => setCurrent(kids[0]!)}>
          继续
        </button>
      ) : null}
      {!single && !multi && gmStr ? (
        <div className="preview-goto">
          <button type="button" onClick={applyGoto}>
            跳转 gotomainline（{gmStr}）
          </button>
          {!/^\d+$/.test(gmStr) ? (
            <p className="preview-hint">非数字跳转目标，可能为跨场景标识，运行时不解析</p>
          ) : !findNodeByDomId(roots, parseInt(gmStr, 10)) ? (
            <p className="preview-hint">当前文件内找不到该 domid</p>
          ) : null}
        </div>
      ) : null}
      {!single && !multi && !gmStr ? (
        <p className="preview-end">叶节点 · 结束</p>
      ) : null}
    </div>
  );
}
