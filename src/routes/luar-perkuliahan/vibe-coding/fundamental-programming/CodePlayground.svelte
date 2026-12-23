<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';

  import { EditorView, lineNumbers, highlightActiveLine, highlightActiveLineGutter, keymap } from '@codemirror/view';
  import { EditorState } from '@codemirror/state';
  import { javascript } from '@codemirror/lang-javascript';
  import { defaultHighlightStyle, syntaxHighlighting, indentOnInput } from '@codemirror/language';
  import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';

  interface Props {
    initialCode: string;
    title?: string;
    description?: string;
    challenge?: string;
    id?: string;
  }

  let { initialCode, title, description, challenge, id = 'playground' }: Props = $props();

  let editorHostEl = $state<HTMLDivElement | null>(null);
  let editorView: EditorView | null = null;
  let currentCode = $state(initialCode);

  interface LogEntry {
    type: 'log' | 'warn' | 'error';
    text: string;
  }

  let outputLogs = $state<LogEntry[]>([]);
  let errorMessage = $state<string | null>(null);
  let isRunning = $state(false);
  let hasRun = $state(false);
  let isSuccess = $state(false);

  function createEditor() {
    if (!browser || !editorHostEl || editorView) return;

    const runKeymap = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          runCode();
          return true;
        }
      },
      indentWithTab
    ]);

    const state = EditorState.create({
      doc: initialCode,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        indentOnInput(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        javascript(),
        runKeymap,
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            currentCode = update.state.doc.toString();
          }
        }),
        EditorView.theme({
          '&': {
            fontSize: '13.5px',
            fontFamily: 'var(--font-mono)',
            backgroundColor: 'var(--color-surface-elevated)',
            color: 'var(--color-ink)',
            minHeight: '120px'
          },
          '.cm-content': {
            padding: '10px 0'
          },
          '.cm-gutters': {
            backgroundColor: 'var(--color-surface-elevated)',
            color: 'var(--color-ink-soft)',
            borderRight: '1px solid var(--color-line)',
            paddingRight: '8px'
          },
          '.cm-activeLine': {
            backgroundColor: 'transparent'
          },
          '.cm-activeLineGutter': {
            backgroundColor: 'transparent',
            color: 'var(--color-ink)'
          },
          '&.cm-focused': {
            outline: 'none'
          }
        })
      ]
    });

    editorView = new EditorView({
      state,
      parent: editorHostEl
    });
  }

  function resetCode() {
    currentCode = initialCode;
    outputLogs = [];
    errorMessage = null;
    hasRun = false;
    isSuccess = false;

    if (editorView) {
      editorView.dispatch({
        changes: {
          from: 0,
          to: editorView.state.doc.length,
          insert: initialCode
        }
      });
    }
  }

  async function runCode() {
    isRunning = true;
    hasRun = true;
    outputLogs = [];
    errorMessage = null;

    const logs: LogEntry[] = [];

    const customConsole = {
      log: (...args: any[]) => {
        logs.push({
          type: 'log',
          text: args.map(a => (typeof a === 'object' && a !== null) ? JSON.stringify(a, null, 2) : String(a)).join(' ')
        });
      },
      warn: (...args: any[]) => {
        logs.push({
          type: 'warn',
          text: args.map(a => (typeof a === 'object' && a !== null) ? JSON.stringify(a, null, 2) : String(a)).join(' ')
        });
      },
      error: (...args: any[]) => {
        logs.push({
          type: 'error',
          text: args.map(a => (typeof a === 'object' && a !== null) ? JSON.stringify(a, null, 2) : String(a)).join(' ')
        });
      }
    };

    // Mock API for networking module
    const mockApi = {
      get: async (endpoint: string) => {
        await new Promise(r => setTimeout(r, 200));
        if (endpoint.includes('user')) {
          return {
            status: 200,
            data: [
              { id: 1, nama: 'Budi', role: 'Frontend' },
              { id: 2, nama: 'Siti', role: 'UI/UX' }
            ]
          };
        }
        return { status: 200, data: { info: `Sukses mengambil data dari ${endpoint}` } };
      },
      post: async (endpoint: string, payload: any) => {
        await new Promise(r => setTimeout(r, 250));
        return {
          status: 201,
          message: 'Data berhasil diterima dan diproses oleh server!',
          payloadDiterima: payload,
          waktu: new Date().toLocaleTimeString('id-ID')
        };
      }
    };

    try {
      // Async execution sandbox
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      const fn = new AsyncFunction('console', 'mockApi', 'JSON', currentCode);
      await fn(customConsole, mockApi, JSON);
      outputLogs = logs;
      isSuccess = true;
    } catch (err: any) {
      outputLogs = logs;
      errorMessage = err?.message || String(err);
      isSuccess = false;
    } finally {
      isRunning = false;
    }
  }

  onMount(() => {
    createEditor();
  });

  onDestroy(() => {
    editorView?.destroy();
  });
</script>

<div class="playground-card" {id}>
  {#if title || description}
    <div class="playground-header">
      {#if title}
        <h4>{title}</h4>
      {/if}
      {#if description}
        <p class="playground-desc">{description}</p>
      {/if}
    </div>
  {/if}

  {#if challenge}
    <div class="challenge-box">
      <strong class="challenge-label">Coba</strong>
      <p>{challenge}</p>
    </div>
  {/if}

  <!-- Editor Container -->
  <div class="editor-wrapper">
    <div class="editor-toolbar">
      <span class="file-tab">snippet.js</span>
      <div class="toolbar-actions">
        <button
          type="button"
          class="btn-reset"
          onclick={resetCode}
        >
          Reset
        </button>
        <button
          type="button"
          class="btn-run"
          class:running={isRunning}
          onclick={runCode}
          title="Ctrl+Enter"
        >
          {isRunning ? 'Berjalan' : 'Jalankan Kode'}
        </button>
      </div>
    </div>

    <!-- CodeMirror mount element -->
    <div class="editor-host" bind:this={editorHostEl}>
      {#if !browser}
        <pre class="fallback-pre"><code>{initialCode}</code></pre>
      {/if}
    </div>

    <!-- Terminal Output -->
    <div class="terminal-panel">
      <div class="terminal-header">
        <span>Output</span>
        {#if hasRun}
          {#if isSuccess}
            <span class="badge success">Sukses</span>
          {:else}
            <span class="badge error">Error</span>
          {/if}
        {/if}
      </div>

      <div class="terminal-body">
        {#if !hasRun}
          <div class="empty-terminal">Belum dijalankan</div>
        {:else if errorMessage}
          <div class="error-msg">
            <code>{errorMessage}</code>
          </div>
          {#if outputLogs.length > 0}
            <div class="partial-logs">
              <span class="partial-label">Sebelum error</span>
              {#each outputLogs as log}
                <div class="log-line {log.type}">
                  <span class="prompt-symbol">&gt;</span>
                  <pre>{log.text}</pre>
                </div>
              {/each}
            </div>
          {/if}
        {:else if outputLogs.length === 0}
          <div class="empty-terminal success-empty">
            Tidak ada output
          </div>
        {:else}
          <div class="log-entries">
            {#each outputLogs as log}
              <div class="log-line {log.type}">
                <span class="prompt-symbol">&gt;</span>
                <pre>{log.text}</pre>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .playground-card {
    background: var(--color-surface-elevated);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: 1.25rem;
    margin: 1.5rem 0;
  }

  .playground-header {
    margin-bottom: 0.75rem;
  }

  .playground-header h4 {
    margin: 0 0 0.25rem 0;
    font-size: 1.15rem;
    color: var(--color-ink);
  }

  .playground-desc {
    margin: 0;
    font-size: 0.92rem;
    color: var(--color-ink-muted);
    line-height: 1.5;
  }

  .challenge-box {
    background: var(--color-surface-soft);
    border-radius: var(--radius);
    padding: 0.6rem 0.85rem;
    margin-bottom: 1rem;
    font-size: 0.9rem;
  }

  .challenge-label {
    display: block;
    font: 700 0.875rem var(--font-display);
    color: var(--color-status-success-text);
    margin-bottom: 0.2rem;
  }

  .challenge-box p {
    margin: 0;
    color: var(--color-ink);
  }

  /* Editor */
  .editor-wrapper {
    border-radius: var(--radius);
    overflow: hidden;
    border: 1px solid var(--color-line);
    background: var(--color-surface-elevated);
  }

  .editor-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: var(--color-surface-soft);
    padding: 0.45rem 0.85rem;
    border-bottom: 1px solid var(--color-line);
  }

  .file-tab {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--color-ink-muted);
    font-family: var(--font-mono);
    font-size: 0.82rem;
    font-weight: 600;
  }

  .toolbar-actions {
    display: flex;
    gap: 0.5rem;
  }

  .btn-reset {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.65rem;
    background: var(--color-surface-elevated);
    color: var(--color-ink);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-sm);
    font-size: 0.8rem;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .btn-reset:hover {
    background: var(--color-surface-soft);
    border-color: var(--color-note-lines);
  }

  .btn-run {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.85rem;
    background: var(--color-surface-muted);
    color: var(--color-ink);
    border: none;
    border-radius: var(--radius-sm);
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.15s ease;
  }

  .btn-run:hover:not(.running) {
    background: var(--color-line);
  }

  .btn-run.running {
    opacity: 0.7;
    cursor: wait;
  }

  .editor-host {
    width: 100%;
    overflow: hidden;
    background: var(--color-surface-elevated);
  }

  .fallback-pre {
    margin: 0;
    padding: 1rem;
    background: var(--color-surface-elevated);
    color: var(--color-ink);
    font-family: var(--font-mono);
    font-size: 0.85rem;
  }

  /* Output */
  .terminal-panel {
    background: var(--color-surface-soft);
    border-top: 1px solid var(--color-line);
    font-family: var(--font-mono);
    font-size: 0.85rem;
  }

  .terminal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.4rem 0.85rem;
    background: var(--color-surface-soft);
    border-bottom: 1px solid var(--color-line);
    color: var(--color-ink-muted);
    font-size: 0.78rem;
    font-weight: 600;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.15rem 0.5rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 600;
  }

  .badge.success {
    background: var(--color-status-success-soft);
    color: var(--color-status-success-text);
  }

  .badge.error {
    background: var(--color-status-warning-soft);
    color: var(--color-status-warning-text);
  }

  .terminal-body {
    padding: 0.75rem 0.85rem;
    min-height: 50px;
    max-height: 220px;
    overflow-y: auto;
    color: var(--color-ink-strong);
  }

  .empty-terminal {
    color: var(--color-ink-muted);
    font-size: 0.82rem;
    font-style: italic;
  }

  .empty-terminal.success-empty {
    color: var(--color-status-success-text);
  }

  .log-entries {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .log-line {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    line-height: 1.45;
  }

  .prompt-symbol {
    color: var(--color-callout-info-text);
    font-weight: 700;
    user-select: none;
  }

  .log-line pre {
    margin: 0;
    white-space: pre-wrap;
    font-family: inherit;
    font-size: inherit;
    color: var(--color-ink);
  }

  .error-msg {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    background: var(--color-status-warning-soft);
    padding: 0.5rem 0.75rem;
    border-radius: var(--radius);
    color: var(--color-status-warning-text);
  }

  .error-msg code {
    white-space: pre-wrap;
    font-size: 0.82rem;
    color: var(--color-status-warning-text);
  }

  .partial-logs {
    margin-top: 0.5rem;
    border-top: 1px dashed var(--color-line);
    padding-top: 0.5rem;
  }

  .partial-label {
    display: block;
    color: var(--color-ink-muted);
    font-size: 0.75rem;
    margin-bottom: 0.25rem;
  }
</style>
