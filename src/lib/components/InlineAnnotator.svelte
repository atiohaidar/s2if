<script lang="ts">
    import { page } from "$app/state";
    import { browser } from "$app/environment";
    import { beforeNavigate } from "$app/navigation";
    import { onMount, onDestroy } from "svelte";
    import { Trash2, PenLine, X } from "lucide-svelte";

    interface TextAnnotation {
        id: string;
        pagePath: string;
        selectedText: string;
        contextBefore: string;
        contextAfter: string;
        comment: string;
        color: 'yellow' | 'blue' | 'green' | 'purple' | 'red';
        createdAt: string;
        updatedAt: string;
    }

    type HighlightColor = TextAnnotation['color'];

    const CONTEXT_LEN = 32;
    const COLORS: HighlightColor[] = ['yellow', 'blue', 'green', 'purple', 'red'];
    const COLOR_LABELS: Record<HighlightColor, string> = {
        yellow: 'Kuning', blue: 'Biru', green: 'Hijau', purple: 'Ungu', red: 'Merah'
    };

    let annotations = $state<TextAnnotation[]>([]);
    let showToolbar = $state(false);
    let toolbarX = $state(0);
    let toolbarY = $state(0);
    let selectedText = $state("");
    let selectionRange: Range | null = null;

    // Comment popover state
    let showComment = $state(false);
    let commentX = $state(0);
    let commentY = $state(0);
    let commentText = $state("");
    let activeAnnotationId = $state<string | null>(null);
    let isEditingComment = $state(false);

    // Color picker sub-menu
    let showColorPicker = $state(false);

    const storageKey = $derived(`s2if-annotations:${page.url.pathname}`);

    function loadAnnotations() {
        if (!browser) return;
        try {
            const raw = localStorage.getItem(storageKey);
            annotations = raw ? JSON.parse(raw) : [];
        } catch { annotations = []; }
    }

    function saveAnnotations() {
        if (!browser) return;
        localStorage.setItem(storageKey, JSON.stringify(annotations));
    }

    function getArticleContainer(): HTMLElement | null {
        return document.querySelector('.note-article');
    }

    // --- Text node utilities ---
    function getTextNodes(container: HTMLElement): Text[] {
        const nodes: Text[] = [];
        const walk = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
        let n: Node | null;
        while ((n = walk.nextNode())) nodes.push(n as Text);
        return nodes;
    }

    function buildFullText(textNodes: Text[]) {
        let full = "";
        const offsets: { node: Text; start: number; end: number }[] = [];
        for (const n of textNodes) {
            const s = full.length;
            full += n.nodeValue || "";
            offsets.push({ node: n, start: s, end: full.length });
        }
        return { full, offsets };
    }

    function findMatchIndex(fullText: string, ann: TextAnnotation): number {
        let idx = 0;
        while ((idx = fullText.indexOf(ann.selectedText, idx)) !== -1) {
            const before = fullText.slice(Math.max(0, idx - CONTEXT_LEN), idx);
            const after = fullText.slice(idx + ann.selectedText.length, idx + ann.selectedText.length + CONTEXT_LEN);
            if (before.endsWith(ann.contextBefore.slice(-Math.min(12, ann.contextBefore.length))) ||
                after.startsWith(ann.contextAfter.slice(0, Math.min(12, ann.contextAfter.length)))) {
                return idx;
            }
            idx += 1;
        }
        return -1;
    }

    function wrapRange(offsets: { node: Text; start: number; end: number }[], startIdx: number, endIdx: number, ann: TextAnnotation) {
        // Collect nodes that overlap our range
        const targets: { node: Text; relStart: number; relEnd: number }[] = [];
        for (const o of offsets) {
            if (o.end <= startIdx || o.start >= endIdx) continue;
            targets.push({
                node: o.node,
                relStart: Math.max(0, startIdx - o.start),
                relEnd: Math.min(o.node.length, endIdx - o.start),
            });
        }
        // Wrap in reverse order to avoid offset shifts
        for (let i = targets.length - 1; i >= 0; i--) {
            const { node, relStart, relEnd } = targets[i];
            if (relStart >= relEnd || !node.parentNode) continue;
            const matchedNode = node.splitText(relStart);
            matchedNode.splitText(relEnd - relStart);
            const mark = document.createElement('mark');
            mark.className = `inline-highlight highlight-${ann.color}`;
            mark.dataset.annotationId = ann.id;
            if (ann.comment) mark.dataset.hasComment = "true";
            matchedNode.parentNode!.replaceChild(mark, matchedNode);
            mark.appendChild(matchedNode);
        }
    }

    function applyAllAnnotations() {
        const container = getArticleContainer();
        if (!container) return;

        const existingMarks = container.querySelectorAll('mark.inline-highlight');
        if (annotations.length === 0 && existingMarks.length === 0) {
            return;
        }

        // Remove existing marks first
        existingMarks.forEach(m => {
            const parent = m.parentNode;
            if (!parent) return;
            while (m.firstChild) parent.insertBefore(m.firstChild, m);
            parent.removeChild(m);
        });

        // Apply each annotation
        for (const ann of annotations) {
            const textNodes = getTextNodes(container);
            const { full, offsets } = buildFullText(textNodes);
            const idx = findMatchIndex(full, ann);
            if (idx === -1) continue;
            wrapRange(offsets, idx, idx + ann.selectedText.length, ann);
        }
    }

    // --- Selection toolbar ---
    function handleSelectionChange() {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.toString().trim()) {
            // Small delay to allow clicks on toolbar
            setTimeout(() => {
                if (!showComment) showToolbar = false;
            }, 200);
            return;
        }
        const container = getArticleContainer();
        if (!container) return;
        const anchor = sel.anchorNode;
        if (!anchor || !container.contains(anchor)) return;

        selectedText = sel.toString().trim();
        selectionRange = sel.getRangeAt(0).cloneRange();
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        toolbarX = rect.left + rect.width / 2;
        toolbarY = rect.top - 8;
        showToolbar = true;
        showColorPicker = false;
    }

    function createHighlight(color: HighlightColor, withComment: boolean) {
        if (!selectionRange || !selectedText) return;
        const container = getArticleContainer();
        if (!container) return;

        // Build context
        const textNodes = getTextNodes(container);
        const { full } = buildFullText(textNodes);
        const idx = full.indexOf(selectedText);
        const ctxBefore = idx > 0 ? full.slice(Math.max(0, idx - CONTEXT_LEN), idx) : "";
        const ctxAfter = full.slice(idx + selectedText.length, idx + selectedText.length + CONTEXT_LEN);

        const ann: TextAnnotation = {
            id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            pagePath: page.url.pathname,
            selectedText,
            contextBefore: ctxBefore,
            contextAfter: ctxAfter,
            comment: "",
            color,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        annotations = [...annotations, ann];
        saveAnnotations();
        window.getSelection()?.removeAllRanges();
        showToolbar = false;
        showColorPicker = false;
        applyAllAnnotations();

        if (withComment) {
            // Open comment editor for this new annotation
            setTimeout(() => openCommentForAnnotation(ann.id), 100);
        }
    }

    function copySelectedText() {
        if (selectedText) navigator.clipboard.writeText(selectedText);
        showToolbar = false;
    }

    // --- Comment popover ---
    function openCommentForAnnotation(annId: string) {
        const mark = document.querySelector(`mark[data-annotation-id="${annId}"]`);
        if (!mark) return;
        const rect = mark.getBoundingClientRect();
        commentX = rect.left + rect.width / 2;
        commentY = rect.bottom + 8;
        activeAnnotationId = annId;
        const ann = annotations.find(a => a.id === annId);
        commentText = ann?.comment || "";
        isEditingComment = !ann?.comment;
        showComment = true;
        showToolbar = false;
    }

    function saveComment() {
        if (!activeAnnotationId) return;
        annotations = annotations.map(a =>
            a.id === activeAnnotationId
                ? { ...a, comment: commentText.trim(), updatedAt: new Date().toISOString() }
                : a
        );
        saveAnnotations();
        isEditingComment = false;
        showComment = false;
        applyAllAnnotations();
    }

    function deleteAnnotation(annId: string) {
        annotations = annotations.filter(a => a.id !== annId);
        saveAnnotations();
        showComment = false;
        activeAnnotationId = null;
        applyAllAnnotations();
    }

    function changeAnnotationColor(annId: string, color: HighlightColor) {
        annotations = annotations.map(a =>
            a.id === annId ? { ...a, color, updatedAt: new Date().toISOString() } : a
        );
        saveAnnotations();
        applyAllAnnotations();
    }

    function handleArticleClick(e: MouseEvent) {
        const mark = (e.target as HTMLElement).closest('mark.inline-highlight') as HTMLElement | null;
        if (!mark) return;
        const annId = mark.dataset.annotationId;
        if (annId) {
            e.preventDefault();
            e.stopPropagation();
            openCommentForAnnotation(annId);
        }
    }

    function handleClickOutside(e: MouseEvent) {
        const target = e.target as HTMLElement;
        if (!document.documentElement.contains(target)) return;

        if (showComment && !target.closest('.ann-comment-popover') && !target.closest('mark.inline-highlight')) {
            showComment = false;
            activeAnnotationId = null;
            isEditingComment = false;
        }
        if (showToolbar && !target.closest('.ann-selection-toolbar')) {
            // Let handleSelectionChange deal with it
        }
    }

    let selectionTimer: ReturnType<typeof setTimeout>;

    function debouncedSelectionChange() {
        clearTimeout(selectionTimer);
        selectionTimer = setTimeout(handleSelectionChange, 150);
    }

    beforeNavigate(() => {
        const container = getArticleContainer();
        if (!container) return;

        container.querySelectorAll('mark.inline-highlight').forEach(m => {
            const parent = m.parentNode;
            if (!parent) return;
            while (m.firstChild) parent.insertBefore(m.firstChild, m);
            parent.removeChild(m);
        });
    });

    onMount(() => {
        loadAnnotations();
        requestAnimationFrame(() => applyAllAnnotations());

        document.addEventListener('selectionchange', debouncedSelectionChange);
        document.addEventListener('click', handleClickOutside);

        const container = getArticleContainer();
        if (container) {
            container.addEventListener('click', handleArticleClick);
        }

        return () => {
            document.removeEventListener('selectionchange', debouncedSelectionChange);
            document.removeEventListener('click', handleClickOutside);
            container?.removeEventListener('click', handleArticleClick);
        };
    });

    // Re-apply when page changes
    $effect(() => {
        if (!browser) return;
        const _key = storageKey; // react to page change
        loadAnnotations();
        requestAnimationFrame(() => applyAllAnnotations());
    });

    // Clamp popover positions to viewport
    function clampX(x: number, width: number): number {
        return Math.max(width / 2 + 8, Math.min(x, window.innerWidth - width / 2 - 8));
    }
    function clampY(y: number): number {
        return Math.max(8, y);
    }

    const activeAnn = $derived(annotations.find(a => a.id === activeAnnotationId));
</script>

<!-- Selection Toolbar (appears on text select) -->
{#if showToolbar}
    <div
        class="ann-selection-toolbar"
        style="left:{clampX(toolbarX, 200)}px; top:{clampY(toolbarY)}px;"
        role="toolbar"
        aria-label="Alat anotasi teks"
    >
        {#if showColorPicker}
            <div class="ann-color-row">
                {#each COLORS as c}
                    <button
                        class="ann-color-dot color-{c}"
                        title="Highlight {COLOR_LABELS[c]}"
                        onclick={() => createHighlight(c, false)}
                        aria-label="Highlight warna {COLOR_LABELS[c]}"
                    ></button>
                {/each}
            </div>
        {:else}
            <button class="ann-tool-btn" onclick={() => showColorPicker = true}>Highlight</button>
            <button class="ann-tool-btn" onclick={() => createHighlight('yellow', true)}>Catatan</button>
            <button class="ann-tool-btn" onclick={copySelectedText}>Salin</button>
        {/if}
    </div>
{/if}

<!-- Comment Popover (appears on highlight click) -->
{#if showComment && activeAnn}
    <div
        class="ann-comment-popover"
        style="left:{clampX(commentX, 300)}px; top:{commentY}px;"
        role="dialog"
        aria-label="Catatan tersemat"
    >
        <div class="ann-comment-header">
            <span class="ann-comment-quote">"{activeAnn.selectedText.length > 50 ? activeAnn.selectedText.slice(0, 50) + '…' : activeAnn.selectedText}"</span>
            <button class="ann-close-btn" onclick={() => { showComment = false; activeAnnotationId = null; }} aria-label="Tutup">
                <X size={14} />
            </button>
        </div>

        <!-- Color selector row -->
        <div class="ann-color-row compact">
            {#each COLORS as c}
                <button
                    class="ann-color-dot color-{c}"
                    class:active={activeAnn.color === c}
                    onclick={() => changeAnnotationColor(activeAnn.id, c)}
                    aria-label="Ubah ke warna {COLOR_LABELS[c]}"
                    title={COLOR_LABELS[c]}
                ></button>
            {/each}
        </div>

        {#if isEditingComment}
            <textarea
                class="ann-comment-input"
                bind:value={commentText}
                aria-label="Catatan"
                rows="3"
                onkeydown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) saveComment(); }}
            ></textarea>
            <div class="ann-comment-actions">
                <button class="ann-btn" onclick={() => { isEditingComment = false; if (!activeAnn.comment) { showComment = false; } }}>Batal</button>
                <button class="ann-btn primary" onclick={saveComment} title="Ctrl+Enter">Simpan</button>
            </div>
        {:else if activeAnn.comment}
            <p class="ann-comment-body">{activeAnn.comment}</p>
            <div class="ann-comment-actions">
                <span class="ann-comment-date">{new Date(activeAnn.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <button class="ann-btn icon" onclick={() => { isEditingComment = true; commentText = activeAnn.comment; }} aria-label="Edit catatan">
                    <PenLine size={15} />
                </button>
                <button class="ann-btn icon danger" onclick={() => deleteAnnotation(activeAnn.id)} aria-label="Hapus highlight">
                    <Trash2 size={15} />
                </button>
            </div>
        {:else}
            <div class="ann-comment-actions no-comment">
                <button class="ann-btn" onclick={() => { isEditingComment = true; commentText = ""; }}>Tambah catatan</button>
                <button class="ann-btn icon danger" onclick={() => deleteAnnotation(activeAnn.id)} aria-label="Hapus highlight">
                    <Trash2 size={15} />
                </button>
            </div>
        {/if}
    </div>
{/if}

<style>
    /* === Selection toolbar === */
    .ann-selection-toolbar {
        position: fixed;
        transform: translate(-50%, -100%);
        z-index: 9999;
        display: flex;
        align-items: center;
        padding: 4px;
        border-radius: 12px;
        background: var(--color-inverse);
        color: var(--color-on-inverse);
        box-shadow: var(--shadow-float);
    }

    .ann-tool-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: 8px;
        background: none;
        color: inherit;
        font-size: 0.8125rem;
        white-space: nowrap;
    }

    .ann-tool-btn:hover {
        background: rgba(255, 255, 255, 0.12);
    }

    /* === Highlight colours === */
    .ann-color-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 4px 8px;
    }

    .ann-color-row.compact {
        padding: 0;
        margin-bottom: 10px;
    }

    .ann-color-dot {
        width: 26px;
        height: 26px;
        padding: 0;
        border: 1px solid var(--color-note-lines);
        border-radius: 50%;
    }

    .ann-color-dot.active {
        outline: 2px solid var(--color-ink);
        outline-offset: 2px;
    }

    .ann-color-dot.color-yellow { background: var(--color-mark-yellow); }
    .ann-color-dot.color-blue   { background: var(--color-mark-blue); }
    .ann-color-dot.color-green  { background: var(--color-mark-green); }
    .ann-color-dot.color-purple { background: var(--color-mark-purple); }
    .ann-color-dot.color-red    { background: var(--color-mark-red); }

    /* === Comment popover === */
    .ann-comment-popover {
        position: fixed;
        transform: translateX(-50%);
        z-index: 9999;
        box-sizing: border-box;
        width: 300px;
        max-width: calc(100vw - 32px);
        padding: 14px;
        border: 1px solid var(--color-line);
        border-radius: 12px;
        background: var(--color-surface);
        color: var(--color-ink);
        box-shadow: var(--shadow-float);
    }

    .ann-comment-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
    }

    .ann-comment-quote {
        flex: 1;
        font-size: 0.8125rem;
        line-height: 1.45;
        color: var(--color-ink-soft);
        overflow: hidden;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        -webkit-box-orient: vertical;
    }

    .ann-close-btn {
        display: flex;
        flex: none;
        padding: 8px;
        margin: -8px -8px 0 0;
        border: 0;
        border-radius: 8px;
        background: none;
        color: var(--color-ink);
    }

    .ann-close-btn:hover {
        background: var(--color-surface-soft);
    }

    .ann-comment-input {
        width: 100%;
        box-sizing: border-box;
        min-height: 72px;
        padding: 8px 10px;
        border: 1px solid var(--color-line);
        border-radius: 8px;
        background: var(--color-surface-elevated);
        font-size: 0.875rem;
        line-height: 1.5;
        resize: vertical;
    }

    .ann-comment-input:focus {
        outline: 2px solid var(--color-ink);
        outline-offset: -1px;
    }

    .ann-comment-body {
        margin: 0;
        max-height: 250px;
        overflow-y: auto;
        font-size: 0.875rem;
        line-height: 1.6;
        white-space: pre-wrap;
    }

    .ann-comment-actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 4px;
        margin-top: 10px;
    }

    .ann-comment-actions.no-comment {
        justify-content: space-between;
        margin-top: 0;
    }

    .ann-comment-date {
        flex: 1;
        font-size: 0.75rem;
        color: var(--color-ink-soft);
    }

    .ann-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: 8px;
        background: none;
        color: var(--color-ink);
        font-size: 0.8125rem;
    }

    .ann-btn:hover {
        background: var(--color-surface-soft);
    }

    .ann-btn.primary {
        background: var(--color-binder);
        color: var(--color-text-on-accent);
    }

    .ann-btn.primary:hover {
        background: var(--color-binder-hover);
    }

    .ann-btn.icon {
        padding: 0 10px;
    }

    .ann-btn.danger {
        color: var(--color-status-warning-text);
    }

    @media (max-width: 768px) {
        .ann-tool-btn,
        .ann-btn {
            min-height: 44px;
        }

        .ann-close-btn {
            padding: 13px;
            margin: -13px -13px 0 0;
        }

        .ann-color-dot {
            width: 36px;
            height: 36px;
        }
    }
</style>
