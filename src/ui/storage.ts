/** Progress and saved code live in localStorage. */
const KEY = 'griblos-greed:v2';
/** v1 saves used the old move("right") API: keep progress and theme, drop the code. */
const OLD_KEY = 'griblos-greed:v1';

interface Saved {
  completed: string[];
  code: Record<string, Record<string, string>>;
  current?: string;
  theme?: 'light' | 'dark';
}

function read(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) {
      const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? '{}') as Partial<Saved>;
      return { completed: old.completed ?? [], code: {}, theme: old.theme };
    }
    const s = JSON.parse(raw) as Saved;
    return { completed: s.completed ?? [], code: s.code ?? {}, current: s.current, theme: s.theme };
  } catch {
    return { completed: [], code: {} };
  }
}

let data = read();
const write = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or disabled - the game still works, it just forgets */
  }
};

export const store = {
  completed: () => new Set(data.completed),
  complete(id: string) {
    if (!data.completed.includes(id)) data.completed.push(id);
    write();
  },
  code: (levelId: string) => data.code[levelId] ?? {},
  saveCode(levelId: string, file: string, source: string) {
    (data.code[levelId] ??= {})[file] = source;
    write();
  },
  forgetCode(levelId: string, file: string) {
    delete data.code[levelId]?.[file];
    write();
  },
  get current() {
    return data.current;
  },
  set current(id: string | undefined) {
    data.current = id;
    write();
  },
  get theme() {
    return data.theme;
  },
  set theme(t: 'light' | 'dark' | undefined) {
    data.theme = t;
    write();
  },
  reset() {
    data = { completed: [], code: {} };
    write();
  },
};
