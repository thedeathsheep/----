export type LoadedFile = {
  name: string;
  text: string;
  handle: FileSystemFileHandle | null;
};

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function openStoryFile(): Promise<LoadedFile | null> {
  const w = window as Window & {
    showOpenFilePicker?: Window['showOpenFilePicker'];
  };
  if (typeof w.showOpenFilePicker === 'function') {
    try {
      const [handle] = await w.showOpenFilePicker({
        types: [
          {
            description: 'JSON',
            accept: { 'application/json': ['.json'] },
          },
        ],
        multiple: false,
      });
      const file = await handle.getFile();
      const text = await file.text();
      return { name: file.name, text, handle };
    } catch (e) {
      if ((e as Error).name === 'AbortError') return null;
      throw e;
    }
  }
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const text = await file.text();
      resolve({ name: file.name, text, handle: null });
    };
    input.click();
  });
}

export async function saveStoryFile(
  handle: FileSystemFileHandle | null,
  defaultName: string,
  text: string,
): Promise<FileSystemFileHandle | null> {
  if (handle && 'createWritable' in handle) {
    const writable = await handle.createWritable();
    await writable.write(text);
    await writable.close();
    return handle;
  }
  const win = window as Window & {
    showSaveFilePicker?: Window['showSaveFilePicker'];
  };
  if (typeof win.showSaveFilePicker === 'function') {
    try {
      const newHandle = await win.showSaveFilePicker({
        suggestedName: defaultName,
        types: [
          {
            description: 'JSON',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await newHandle.createWritable();
      await writable.write(text);
      await writable.close();
      return newHandle;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return null;
      throw e;
    }
  }
  downloadText(defaultName, text);
  return null;
}

export type ProjectJsonFile = {
  name: string;
  text: string;
  handle: FileSystemFileHandle | null;
};

export async function openProjectFolder(): Promise<ProjectJsonFile[]> {
  const w = window as Window & {
    showDirectoryPicker?: Window['showDirectoryPicker'];
  };
  if (typeof w.showDirectoryPicker !== 'function') {
    throw new Error('Directory picker not supported in this browser');
  }
  const dir = await w.showDirectoryPicker();
  const out: ProjectJsonFile[] = [];
  type DirEntryIter = AsyncIterableIterator<[string, FileSystemHandle]>;
  const entries = (
    dir as unknown as { entries(): DirEntryIter }
  ).entries();
  for await (const [name, entry] of entries) {
    if (entry.kind !== 'file' || !name.endsWith('.json')) continue;
    if (!name.includes('卡塔西斯')) continue;
    const fh = entry as FileSystemFileHandle;
    const file = await fh.getFile();
    const text = await file.text();
    out.push({ name, text, handle: fh });
  }
  out.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
  return out;
}
