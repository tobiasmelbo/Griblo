/** The code window: CodeMirror 6 with one tab per level file. */
import {
  acceptCompletion,
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import { indentLess, indentMore } from '@codemirror/commands';
import { indentUnit } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import {
  Compartment,
  countColumn,
  EditorSelection,
  EditorState,
  Prec,
  StateEffect,
  StateField,
  type Extension,
} from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  Decoration,
  EditorView,
  keymap,
  showTooltip,
  ViewPlugin,
  type Command,
  type DecorationSet,
  type Tooltip,
  type ViewUpdate,
} from '@codemirror/view';
import { basicSetup } from 'codemirror';
import type { LevelFile } from '../engine/types';
import type { CompletionItem, SignatureInfo } from '../sim/python';

const INDENT = 4;

const setErrorLine = StateEffect.define<number | null>();

const errorLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    if (tr.docChanged) return Decoration.none;
    for (const e of tr.effects) {
      if (!e.is(setErrorLine)) continue;
      if (e.value === null || e.value < 1 || e.value > tr.state.doc.lines) return Decoration.none;
      const line = tr.state.doc.line(e.value);
      return Decoration.set([Decoration.line({ class: 'cm-error-line' }).range(line.from)]);
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/** Asks Python (Jedi) what could come next. */
export interface Completer {
  complete(source: string, line: number, column: number, typed: string): Promise<{ id: number; items: CompletionItem[] }>;
  doc(completeId: number, index: number): Promise<string>;
  /** The function call the cursor is inside, if any. */
  signature(source: string, line: number, column: number): Promise<SignatureInfo | null>;
}

// ------------------------------------------------------------- indenting

/**
 * Tab like VSCode: accept a suggestion if the list is open, indent the lines
 * if text is selected, otherwise insert spaces up to the next tab stop.
 */
const tabKey: Command = (view) => {
  if (acceptCompletion(view)) return true;
  const { state } = view;
  if (state.readOnly) return false;
  if (state.selection.ranges.some((r) => !r.empty)) return indentMore(view);
  view.dispatch(
    state.changeByRange((range) => {
      const line = state.doc.lineAt(range.head);
      const column = countColumn(line.text.slice(0, range.head - line.from), INDENT);
      const spaces = ' '.repeat(INDENT - (column % INDENT));
      return { changes: { from: range.head, insert: spaces }, range: EditorSelection.cursor(range.head + spaces.length) };
    }),
    { scrollIntoView: true, userEvent: 'input.indent' },
  );
  return true;
};

const indentKeys = Prec.high(keymap.of([{ key: 'Tab', run: tabKey, shift: (view) => indentLess(view) }]));

// -------------------------------------------------------- signature help

interface SignatureTip {
  pos: number;
  info: SignatureInfo;
}

const setSignature = StateEffect.define<SignatureTip | null>();

const signatureField = StateField.define<SignatureTip | null>({
  create: () => null,
  update(tip, tr) {
    for (const e of tr.effects) if (e.is(setSignature)) return e.value;
    return tip && tr.docChanged ? { ...tip, pos: tr.changes.mapPos(tip.pos) } : tip;
  },
  provide: (f) => showTooltip.from(f, (tip): Tooltip | null => (tip ? { pos: tip.pos, above: true, create: () => ({ dom: signatureDom(tip.info) }) } : null)),
});

function signatureDom(info: SignatureInfo): HTMLElement {
  const dom = document.createElement('div');
  dom.className = 'cm-signature';
  const head = document.createElement('div');
  head.className = 'cm-signature-head';
  head.append(`${info.name}(`);
  info.params.forEach((p, i) => {
    if (i) head.append(', ');
    const span = document.createElement('span');
    span.textContent = p;
    if (i === info.index) span.className = 'cm-signature-active';
    head.append(span);
  });
  head.append(`)${info.ret ? ` ${info.ret}` : ''}`);
  dom.append(head);
  if (info.doc) {
    const doc = document.createElement('div');
    doc.className = 'cm-doc';
    doc.textContent = info.doc;
    dom.append(doc);
  }
  return dom;
}

/** Is there an unclosed "(" before the cursor on this line? Saves asking Jedi most of the time. */
function insideCall(state: EditorState, pos: number): boolean {
  const line = state.doc.lineAt(pos);
  let depth = 0;
  for (let i = pos - line.from - 1; i >= 0; i--) {
    const ch = line.text[i];
    if (ch === ')') depth++;
    else if (ch === '(' && depth-- === 0) return true;
  }
  return false;
}

/** While the cursor is inside a call's brackets, show what the function wants. */
function signatureHelp(completer: () => Completer | null): Extension {
  const plugin = ViewPlugin.fromClass(
    class {
      private timer = 0;
      private asked = 0;

      constructor(private view: EditorView) {}

      update(u: ViewUpdate) {
        if (!u.docChanged && !u.selectionSet && !u.focusChanged) return;
        clearTimeout(this.timer);
        const asked = ++this.asked;
        const { state } = u;
        const sel = state.selection.main;
        if (!u.view.hasFocus || !sel.empty || !insideCall(state, sel.head)) {
          if (state.field(signatureField)) this.timer = window.setTimeout(() => this.show(asked, null));
          return;
        }
        this.timer = window.setTimeout(() => void this.ask(asked), 150);
      }

      private async ask(asked: number) {
        const c = completer();
        if (!c) return;
        const { state } = this.view;
        const pos = state.selection.main.head;
        const line = state.doc.lineAt(pos);
        const info = await c.signature(state.doc.toString(), line.number, pos - line.from);
        this.show(asked, info ? { pos, info } : null);
      }

      private show(asked: number, tip: SignatureTip | null) {
        if (asked !== this.asked) return; // the cursor has moved on since
        if (!tip && !this.view.state.field(signatureField)) return;
        this.view.dispatch({ effects: setSignature.of(tip) });
      }

      destroy() {
        clearTimeout(this.timer);
      }
    },
  );
  const escape = keymap.of([
    {
      key: 'Escape',
      run: (view) => {
        if (!view.state.field(signatureField)) return false;
        view.dispatch({ effects: setSignature.of(null) });
        return true;
      },
    },
  ]);
  return [signatureField, plugin, escape];
}

const CM_TYPE: Record<string, string> = {
  function: 'function',
  property: 'property',
  class: 'class',
  module: 'namespace',
  keyword: 'keyword',
  instance: 'variable',
  statement: 'variable',
  param: 'variable',
};

function jediSource(completer: () => Completer | null) {
  return async (ctx: CompletionContext): Promise<CompletionResult | null> => {
    const c = completer();
    const word = ctx.matchBefore(/\w*/);
    if (!c || !word) return null;
    const afterDot = ctx.state.sliceDoc(word.from - 1, word.from) === '.';
    if (!ctx.explicit && !afterDot && word.text.length === 0) return null;
    // Skip comments and plain words inside strings.
    const lineObj = ctx.state.doc.lineAt(word.from);
    const before = lineObj.text.slice(0, word.from - lineObj.from);
    if (before.includes('#')) return null;

    const { id, items } = await c.complete(ctx.state.doc.toString(), lineObj.number, word.from - lineObj.from, word.text);
    if (ctx.aborted || !items.length) return null;
    const options: Completion[] = items.map((it, index) => ({
      label: it.label,
      type: it.type === 'function' && afterDot ? 'method' : (CM_TYPE[it.type] ?? 'text'),
      detail: it.detail || undefined,
      info: async () => {
        const text = await c.doc(id, index);
        if (!text) return null;
        const el = document.createElement('div');
        el.className = 'cm-doc';
        el.textContent = text;
        return el;
      },
    }));
    return { from: word.from, options, validFor: /^\w*$/ };
  };
}

export class CodeWindow {
  private view: EditorView;
  private states = new Map<string, EditorState>();
  private files: LevelFile[] = [];
  private active = '';
  private theme = new Compartment();
  private dark = false;
  private tabsEl: HTMLElement;
  private lockEl: HTMLElement;
  onChange: (name: string, source: string) => void = () => {};
  completer: Completer | null = null;

  constructor(host: HTMLElement, tabsEl: HTMLElement, lockEl: HTMLElement) {
    this.tabsEl = tabsEl;
    this.lockEl = lockEl;
    this.view = new EditorView({ parent: host });
  }

  load(files: LevelFile[], saved: Record<string, string>) {
    this.files = files;
    this.states.clear();
    this.active = ''; // don't stash the previous level's buffer over the new one
    for (const f of files) {
      const doc = f.mode === 'edit' ? (saved[f.name] ?? f.source) : f.source;
      this.states.set(f.name, this.makeState(f, doc));
    }
    this.renderTabs();
    this.show(files[0].name);
  }

  /** Current text of every editable file. */
  playerFiles(): Record<string, string> {
    this.stash();
    const out: Record<string, string> = {};
    for (const f of this.files) if (f.mode === 'edit') out[f.name] = this.states.get(f.name)!.doc.toString();
    return out;
  }

  resetFile(name: string) {
    const f = this.files.find((x) => x.name === name);
    if (!f) return;
    this.states.set(name, this.makeState(f, f.source));
    if (this.active === name) this.view.setState(this.states.get(name)!);
    this.onChange(name, f.source);
  }

  get activeFile() {
    return this.active;
  }

  showError(file: string | undefined, line: number | undefined) {
    if (!file || !this.states.has(file)) return;
    this.show(file);
    if (!line) return;
    const doc = this.view.state.doc;
    if (line > doc.lines) return;
    this.view.dispatch({
      effects: [setErrorLine.of(line), EditorView.scrollIntoView(doc.line(line).from, { y: 'center' })],
    });
  }

  clearError() {
    this.view.dispatch({ effects: setErrorLine.of(null) });
  }

  setDark(dark: boolean) {
    this.dark = dark;
    this.view.dispatch({ effects: this.theme.reconfigure(this.themeExt()) });
    // Rebuild stashed states so switching tabs keeps the theme.
    this.stash();
    for (const f of this.files) {
      const st = this.states.get(f.name)!;
      this.states.set(f.name, this.makeState(f, st.doc.toString()));
    }
  }

  private themeExt(): Extension {
    return this.dark ? oneDark : [];
  }

  private makeState(f: LevelFile, doc: string) {
    const locked = f.mode === 'locked';
    return EditorState.create({
      doc,
      extensions: [
        basicSetup,
        python(),
        errorLine,
        this.theme.of(this.themeExt()),
        EditorState.tabSize.of(INDENT),
        indentUnit.of(' '.repeat(INDENT)),
        indentKeys,
        EditorState.readOnly.of(locked),
        EditorView.editable.of(!locked),
        locked
          ? EditorView.editorAttributes.of({ class: 'cm-locked' })
          : [autocompletion({ override: [jediSource(() => this.completer)], icons: true }), signatureHelp(() => this.completer)],
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !locked) this.onChange(f.name, u.state.doc.toString());
        }),
      ],
    });
  }

  private stash() {
    if (this.active) this.states.set(this.active, this.view.state);
  }

  private show(name: string) {
    this.stash();
    this.active = name;
    this.view.setState(this.states.get(name)!);
    const file = this.files.find((f) => f.name === name)!;
    this.lockEl.hidden = file.mode !== 'locked';
    for (const tab of this.tabsEl.children) tab.classList.toggle('active', (tab as HTMLElement).dataset.name === name);
  }

  private renderTabs() {
    this.tabsEl.replaceChildren(
      ...this.files.map((f) => {
        const b = document.createElement('button');
        b.className = 'tab';
        b.dataset.name = f.name;
        b.textContent = (f.mode === 'locked' ? '🔒 ' : '') + f.name;
        b.title = f.mode === 'locked' ? 'Locked - you can read this, but not change it' : 'Your code';
        b.onclick = () => this.show(f.name);
        return b;
      }),
    );
  }
}
