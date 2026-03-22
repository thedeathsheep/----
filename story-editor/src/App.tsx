import { useCallback, useMemo, useState } from 'react';
import { NodeInspector } from './components/NodeInspector';
import { PreviewPlayer } from './components/PreviewPlayer';
import { StoryGraph } from './components/StoryGraph';
import { StoryTree } from './components/StoryTree';
import { openProjectFolder, openStoryFile, saveStoryFile } from './io/fileAccess';
import {
  createEmptyNode,
  nextDomId,
  parseStoryJson,
  stringifyStoryJson,
  type StoryNode,
} from './model/storyNode';
import type { TreePath } from './model/treePath';
import './App.css';

type Tab = 'tree' | 'graph' | 'preview' | 'project';

type ProjectEntry = {
  name: string;
  roots: StoryNode[];
  handle: FileSystemFileHandle | null;
  hadBom: boolean;
};

export default function App() {
  const [roots, setRoots] = useState<StoryNode[]>([]);
  const [fileName, setFileName] = useState('未命名.json');
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [hadBom, setHadBom] = useState(false);
  const [selectedPath, setSelectedPath] = useState<TreePath | null>(null);
  const [pretty, setPretty] = useState(true);
  const [bomWrite, setBomWrite] = useState(false);
  const [tab, setTab] = useState<Tab>('graph');
  const [error, setError] = useState<string | null>(null);
  const [project, setProject] = useState<ProjectEntry[]>([]);
  const [savedPositions, setSavedPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  const loadFromText = useCallback(
    (name: string, text: string, handle: FileSystemFileHandle | null) => {
      const { hadBom: bom, roots: r } = parseStoryJson(text);
      setFileName(name);
      setFileHandle(handle);
      setHadBom(bom);
      setBomWrite(bom);
      setRoots(r);
      setSelectedPath(r.length ? [0] : null);
      setSavedPositions({});
      setTab('graph');
      setError(null);
    },
    [],
  );

  const onOpen = async () => {
    try {
      const f = await openStoryFile();
      if (!f) return;
      loadFromText(f.name, f.text, f.handle);
    } catch (e) {
      setError(String(e));
    }
  };

  const buildOutput = useCallback(() => {
    return stringifyStoryJson(roots, { pretty, bom: bomWrite });
  }, [roots, pretty, bomWrite]);

  const onSave = async () => {
    try {
      const text = buildOutput();
      const h = await saveStoryFile(fileHandle, fileName, text);
      if (h) setFileHandle(h);
    } catch (e) {
      setError(String(e));
    }
  };

  const onAddRoot = () => {
    const id = nextDomId(roots);
    const node = createEmptyNode(id);
    const next = [...roots, node];
    setRoots(next);
    setSelectedPath([next.length - 1]);
  };

  const onOpenProject = async () => {
    try {
      const files = await openProjectFolder();
      const entries: ProjectEntry[] = [];
      for (const f of files) {
        try {
          const { hadBom: bom, roots: r } = parseStoryJson(f.text);
          entries.push({ name: f.name, roots: r, handle: f.handle, hadBom: bom });
        } catch {
          entries.push({
            name: f.name,
            roots: [],
            handle: f.handle,
            hadBom: false,
          });
        }
      }
      setProject(entries);
      setTab('project');
    } catch (e) {
      setError(String(e));
    }
  };

  const loadProjectEntry = (e: ProjectEntry) => {
    setFileName(e.name);
    setFileHandle(e.handle);
    setHadBom(e.hadBom);
    setBomWrite(e.hadBom);
    setRoots(e.roots);
    setSelectedPath(e.roots.length ? [0] : null);
    setSavedPositions({});
    setTab('graph');
    setError(null);
  };

  const gotoIndex = useMemo(() => {
    const m = new Map<string, string[]>();
    const walk = (n: StoryNode, fileHint: string) => {
      const g = n.gotomainline;
      if (typeof g === 'string' && g.trim()) {
        const k = g.trim();
        const arr = m.get(k) ?? [];
        if (!arr.includes(fileHint)) arr.push(fileHint);
        m.set(k, arr);
      }
      for (const c of n.child) walk(c, fileHint);
    };
    for (const p of project) {
      for (const r of p.roots) walk(r, p.name);
    }
    return m;
  }, [project]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>分支剧本编辑器</h1>
        <div className="app-toolbar">
          <button type="button" onClick={onOpen}>
            打开…
          </button>
          <button type="button" onClick={onSave}>
            保存
          </button>
          <button type="button" onClick={onAddRoot}>
            添加根节点
          </button>
          <label className="chk">
            <input
              type="checkbox"
              checked={pretty}
              onChange={(e) => setPretty(e.target.checked)}
            />
            格式化 JSON
          </label>
          <label className="chk">
            <input
              type="checkbox"
              checked={bomWrite}
              onChange={(e) => setBomWrite(e.target.checked)}
            />
            写入 UTF-8 BOM
          </label>
          <span className="file-name">{fileName}</span>
          {hadBom ? <span className="badge">读入含 BOM</span> : null}
        </div>
        <nav className="app-tabs">
          {(
            [
              ['graph', '关系图'],
              ['tree', '树与属性'],
              ['preview', '试玩'],
              ['project', '工程'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={tab === k ? 'tab tab--on' : 'tab'}
              onClick={() => setTab(k)}
            >
              {label}
            </button>
          ))}
          <button type="button" className="tab tab--ghost" onClick={onOpenProject}>
            打开工程目录…
          </button>
        </nav>
      </header>
      {error ? <div className="app-error">{error}</div> : null}
      <main className="app-main">
        {tab === 'tree' ? (
          <>
            <aside className="pane pane--tree">
              {roots.length === 0 ? (
                <p className="tree-empty">无节点。使用「打开」载入 JSON，或点「添加根节点」。</p>
              ) : (
                <StoryTree
                  roots={roots}
                  selectedPath={selectedPath}
                  onSelect={(p) => setSelectedPath(p)}
                />
              )}
            </aside>
            <section className="pane pane--inspector">
              <NodeInspector
                roots={roots}
                selectedPath={selectedPath}
                onChangeRoots={setRoots}
                onSelectPath={setSelectedPath}
              />
            </section>
          </>
        ) : null}
        {tab === 'graph' ? (
          <section className="pane pane--full">
            <StoryGraph
              roots={roots}
              onChangeRoots={setRoots}
              selectedPath={selectedPath}
              onSelectPath={setSelectedPath}
              savedPositions={savedPositions}
              onPositionsChange={(partial) =>
                setSavedPositions((p) => ({ ...p, ...partial }))
              }
            />
          </section>
        ) : null}
        {tab === 'preview' ? (
          <section className="pane pane--preview">
            <PreviewPlayer roots={roots} />
          </section>
        ) : null}
        {tab === 'project' ? (
          <section className="pane pane--project">
            <h2>工程文件</h2>
            {project.length === 0 ? (
              <p>请点击「打开工程目录」选择包含 卡塔西斯*.json 的文件夹。</p>
            ) : (
              <table className="project-table">
                <thead>
                  <tr>
                    <th>文件</th>
                    <th>根节点数</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {project.map((e) => (
                    <tr key={e.name}>
                      <td>{e.name}</td>
                      <td>{e.roots.length}</td>
                      <td>
                        <button type="button" onClick={() => loadProjectEntry(e)}>
                          载入编辑
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <h3>gotomainline 索引（跨文件参考）</h3>
            <ul className="goto-index">
              {[...gotoIndex.entries()].map(([k, files]) => (
                <li key={k}>
                  <code>{k}</code> → {files.join(', ')}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}
