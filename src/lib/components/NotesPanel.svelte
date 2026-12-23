<script lang="ts">
    import { page } from "$app/state";
    import { onDestroy, onMount, untrack } from "svelte";
    import { browser } from "$app/environment";
    import { base } from "$app/paths";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";
    import { EditorState, Compartment } from "@codemirror/state";
    import {
        EditorView,
        drawSelection,
        dropCursor,
        highlightActiveLine,
        highlightActiveLineGutter,
        highlightSpecialChars,
        keymap,
        lineNumbers,
        rectangularSelection,
        ViewUpdate,
    } from "@codemirror/view";
    import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
    import { defaultHighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language";
    import { markdown } from "@codemirror/lang-markdown";
    import { javascript } from "@codemirror/lang-javascript";
    import { python } from "@codemirror/lang-python";
    import { json } from "@codemirror/lang-json";

    interface Props {
        isOpen?: boolean;
        onToggle?: () => void;
        overridePathname?: string;
    }

    let { isOpen = $bindable(false), onToggle, overridePathname }: Props = $props();

    const activePathname = $derived(overridePathname || page.url.pathname);

    let notes = $state("");
    let isSaving = $state(false);
    let lastSaved = $state<Date | null>(null);
    let feedback = $state("");
    let feedbackTone = $state<"info" | "success" | "error">("info");
    let previousOpen = false;
    let toggleButtonEl = $state<HTMLButtonElement | null>(null);
    let editorHostEl = $state<HTMLDivElement | null>(null);
    let importInputEl = $state<HTMLInputElement | null>(null);
    let menuButtonEl = $state<HTMLButtonElement | null>(null);
    let editorView: EditorView | null = null;
    let isFullscreen = $state(false);
    let menuOpen = $state(false);
    let popoutWindow: Window | null = null;

    function closePopoutOnUnload() {
        popoutWindow?.close();
    }
    let editorMode = $state<"notes" | "code">("notes");
    
    // Resize states
    let panelWidth = $state(320);
    const MIN_WIDTH = 250;
    const MAX_WIDTH = 800;
    let isResizing = $state(false);
    let codeLanguage = $state<"markdown" | "javascript" | "typescript" | "python" | "json">("javascript");
    let prefsLoaded = $state(false);
    let typingStamps = $state<number[]>([]);
    let typingMeterTick = $state(0);
    let isSyncing = false;

    const languageCompartment = new Compartment();

    // Get storage key based on active page path
    const storageKey = $derived(`s2if-notes:${activePathname}`);
    const modeKey = $derived(`s2if-notes-mode:${activePathname}`);
    const languageKey = $derived(`s2if-notes-language:${activePathname}`);
    const panelId = $derived(`notes-panel-${activePathname.replace(/[^a-zA-Z0-9]+/g, "-")}`);
    const typingRate = $derived.by(() => {
        typingMeterTick;

        const now = Date.now();
        return typingStamps.filter((timestamp) => now - timestamp <= 1000).length;
    });

    const typingRateLabel = $derived(`${typingRate} ketik/detik`);
    const typingFillWidth = $derived(Math.min(100, typingRate * 8));
    const typingState = $derived.by(() => {
        if (typingRate >= 12) {
            return "overdrive";
        }

        if (typingRate >= 5) {
            return "active";
        }

        if (typingRate >= 2) {
            return "warm";
        }

        return "calm";
    });

    function getLanguageExtension() {
        if (editorMode === "notes") {
            return markdown();
        }

        switch (codeLanguage) {
            case "typescript":
                return javascript({ typescript: true });
            case "python":
                return python();
            case "json":
                return json();
            case "markdown":
                return markdown();
            default:
                return javascript();
        }
    }

    function syncEditorContent(nextNotes: string) {
        if (!editorView) {
            return;
        }

        const currentNotes = editorView.state.doc.toString();
        if (currentNotes === nextNotes) {
            return;
        }

        isSyncing = true;
        editorView.dispatch({
            changes: {
                from: 0,
                to: editorView.state.doc.length,
                insert: nextNotes,
            },
        });
        isSyncing = false;
    }

    function reconfigureLanguage() {
        if (!editorView) {
            return;
        }

        editorView.dispatch({
            effects: languageCompartment.reconfigure(getLanguageExtension()),
        });
    }

    function focusEditor() {
        queueMicrotask(() => {
            editorView?.focus();
        });
    }

    function setFeedback(
        message: string,
        tone: "info" | "success" | "error" = "info",
    ) {
        feedback = message;
        feedbackTone = tone;
    }

    function registerTypingPulse() {
        const now = Date.now();
        typingStamps = [...typingStamps, now];
        typingMeterTick += 1;
    }

    function drainTypingStamps() {
        if (typingStamps.length === 0) {
            return;
        }

        const now = Date.now();
        typingStamps = typingStamps.filter((timestamp) => now - timestamp <= 1000);
        typingMeterTick += 1;
    }

    function loadPreferences() {
        if (!browser) {
            return;
        }

        prefsLoaded = false;

        const storedMode = localStorage.getItem(modeKey);
        editorMode = storedMode === "code" ? "code" : "notes";

        const storedLanguage = localStorage.getItem(languageKey);
        if (
            storedLanguage === "markdown" ||
            storedLanguage === "javascript" ||
            storedLanguage === "typescript" ||
            storedLanguage === "python" ||
            storedLanguage === "json"
        ) {
            codeLanguage = storedLanguage;
        } else if (editorMode === "code") {
            codeLanguage = "javascript";
        }

        prefsLoaded = true;
    }

    // Load notes from localStorage on mount and when page changes
    $effect(() => {
        if (!browser) return;
        
        // This makes the effect react ONLY to storageKey changes
        const key = storageKey;
        
        untrack(() => {
            const saved = localStorage.getItem(key);
            notes = saved ?? "";
            lastSaved = null;
            setFeedback("");
            loadPreferences();
            
            // Explicitly sync editor if it exists
            if (editorView) {
                syncEditorContent(notes);
            }
        });
    });

    $effect(() => {
        if (previousOpen === isOpen) {
            return;
        }

        if (isOpen) {
            queueMicrotask(() => {
                focusEditor();
            });
        } else {
            queueMicrotask(() => {
                toggleButtonEl?.focus();
            });
        }

        previousOpen = isOpen;
    });

    $effect(() => {
        if (!editorView) {
            return;
        }

        reconfigureLanguage();
    });

    $effect(() => {
        if (!browser || !prefsLoaded) {
            return;
        }

        localStorage.setItem(modeKey, editorMode);
    });

    $effect(() => {
        if (!browser || !prefsLoaded) {
            return;
        }

        localStorage.setItem(languageKey, codeLanguage);
    });

    $effect(() => {
        if (!isOpen) {
            isFullscreen = false;
            menuOpen = false;
        }
    });

    $effect(() => {
        if (!browser) return;
        const savedWidth = localStorage.getItem("s2if-notes-width");
        if (savedWidth) {
            const parsed = parseInt(savedWidth, 10);
            if (!isNaN(parsed) && parsed >= MIN_WIDTH && parsed <= MAX_WIDTH) {
                panelWidth = parsed;
            }
        }
    });

    $effect(() => {
        if (browser) {
            document.documentElement.style.setProperty('--notes-width', `${panelWidth}px`);
        }
    });

    function startResize(e: MouseEvent) {
        if (isFullscreen) return;
        isResizing = true;
        e.preventDefault();
        
        function onMouseMove(e: MouseEvent) {
            if (!isResizing) return;
            let newWidth = window.innerWidth - e.clientX;
            newWidth = Math.max(MIN_WIDTH, Math.min(newWidth, MAX_WIDTH));
            panelWidth = newWidth;
        }

        function onMouseUp() {
            isResizing = false;
            if (browser) {
                localStorage.setItem("s2if-notes-width", panelWidth.toString());
            }
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("mouseup", onMouseUp);
        }

        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
    }

    // Auto-save with debounce
    let saveTimeout: ReturnType<typeof setTimeout>;

    function saveToStorage(key: string, value: string): boolean {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (e) {
            return false;
        }
    }

    function handleInput() {
        if (!browser) return;
        isSaving = true;
        registerTypingPulse();
        clearTimeout(saveTimeout);
        
        // Tangkap key dan value saat ini, agar tidak salah simpan jika pindah halaman cepat
        const keyToSave = storageKey;
        const valueToSave = notes;

        saveTimeout = setTimeout(() => {
            const success = saveToStorage(keyToSave, valueToSave);
            isSaving = false;
            if (success) {
                lastSaved = new Date();
                setFeedback("");
            } else {
                setFeedback("Memori browser penuh. Ekspor lalu hapus catatan lama.", "error");
            }
        }, 500);
    }

    function handleEditorUpdate(update: ViewUpdate) {
        if (!update.docChanged || isSyncing) {
            return;
        }

        notes = update.state.doc.toString();
        handleInput();
    }

    function createEditor() {
        if (!browser || !editorHostEl || editorView) {
            return;
        }

        editorView = new EditorView({
            state: EditorState.create({
                doc: notes,
                extensions: [
                    lineNumbers(),
                    highlightActiveLineGutter(),
                    highlightSpecialChars(),
                    history(),
                    drawSelection(),
                    dropCursor(),
                    rectangularSelection(),
                    highlightActiveLine(),
                    indentOnInput(),
                    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
                    keymap.of([
                        {
                            key: "Alt-z",
                            run: () => {
                                toggleFullscreen();
                                return true;
                            }
                        },
                        {
                            key: "Mod-Shift-f",
                            run: () => {
                                toggleFullscreen();
                                return true;
                            }
                        },
                        {
                            key: "Escape",
                            run: () => {
                                if (isFullscreen) {
                                    isFullscreen = false;
                                    focusEditor();
                                    return true;
                                }
                                closePanel();
                                return true;
                            }
                        },
                        {
                            key: "Mod-m",
                            run: () => {
                                toggleEditorMode();
                                return true;
                            }
                        },
                        ...defaultKeymap, 
                        ...historyKeymap, 
                        indentWithTab
                    ]),
                    EditorView.lineWrapping,
                    EditorView.contentAttributes.of({
                        spellcheck: "true",
                        autocapitalize: "sentences",
                        autocorrect: "on",
                    }),
                    EditorView.updateListener.of(handleEditorUpdate),
                    languageCompartment.of(getLanguageExtension()),
                ],
            }),
            parent: editorHostEl,
        });
    }

    function destroyEditor() {
        editorView?.destroy();
        editorView = null;
    }

    onMount(() => {
        createEditor();

        const activityInterval = setInterval(() => {
            drainTypingStamps();
        }, 350);

        function handleStorageEvent(event: StorageEvent) {
            if (event.key === storageKey) {
                const newVal = event.newValue ?? "";
                if (newVal !== notes) {
                    notes = newVal;
                    syncEditorContent(notes);
                    setFeedback("Diperbarui dari tab lain", "info");
                }
            }
        }

        window.addEventListener("storage", handleStorageEvent);

        return () => {
            clearInterval(activityInterval);
            destroyEditor();
            window.removeEventListener("storage", handleStorageEvent);
        };
    });

    function togglePanel() {
        if (onToggle) {
            onToggle();
        } else {
            isOpen = !isOpen;
        }

        if (!isOpen) {
            isFullscreen = false;
        }
    }

    function closePanel() {
        isFullscreen = false;
        if (onToggle) {
            onToggle();
        } else {
            isOpen = false;
        }
    }

    function popoutNotes() {
        closePanel();
        if (browser) {
            popoutWindow = window.open(
                `${base}/notes-popout?pathname=${encodeURIComponent(activePathname)}`,
                `NotesPopout-${activePathname.replace(/[^a-zA-Z0-9]/g, "")}`,
                "width=650,height=800,menubar=no,toolbar=no,location=no,status=no"
            );

            // DETECT POPUP BLOCKER
            if (!popoutWindow || popoutWindow.closed || typeof popoutWindow.closed === 'undefined') {
                setFeedback("Browser memblokir jendela baru. Izinkan pop-up untuk situs ini, lalu coba lagi.", "error");
                return;
            }

            // AUTO CLOSE ON PARENT UNLOAD
            window.addEventListener('beforeunload', closePopoutOnUnload);
        }
    }

    function toggleEditorMode() {
        editorMode = editorMode === "notes" ? "code" : "notes";

        focusEditor();
    }

    function toggleFullscreen() {
        if (!isOpen) {
            return;
        }

        isFullscreen = !isFullscreen;
        focusEditor();
    }

    function clearNotes() {
        if (confirm("Hapus semua catatan untuk halaman ini?")) {
            notes = "";
            localStorage.removeItem(storageKey);
            lastSaved = null;
            typingStamps = [];
            typingMeterTick += 1;
            setFeedback("Catatan dihapus", "info");
            syncEditorContent("");
        }
    }

    function exportNotes() {
        if (!browser) return;

        const payload = {
            version: 1,
            pagePath: activePathname,
            exportedAt: new Date().toISOString(),
            notes,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
            type: "application/json",
        });

        const safePageName = (activePathname.split("/").pop() || "beranda")
            .replace(/[^a-zA-Z0-9-]/g, "-")
            .toLowerCase();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `notes-${safePageName}.json`;
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        setFeedback("Diekspor", "success");
    }

    function openImportDialog() {
        importInputEl?.click();
    }

    async function importNotes(event: Event) {
        const target = event.currentTarget as HTMLInputElement;
        const file = target.files?.[0];
        if (!file) {
            return;
        }

        try {
            const raw = await file.text();
            const parsed = JSON.parse(raw) as {
                notes?: unknown;
                pagePath?: unknown;
            };

            if (typeof parsed.notes !== "string") {
                throw new Error("Format file tidak valid.");
            }

            notes = parsed.notes;
            const success = saveToStorage(storageKey, notes);
            if (success) {
                lastSaved = new Date();
                typingStamps = [];
                typingMeterTick += 1;
                setFeedback("Diimpor", "success");
                syncEditorContent(notes);
            } else {
                setFeedback("Memori browser penuh. Hapus catatan lama dulu.", "error");
            }

            if (
                typeof parsed.pagePath === "string" &&
                parsed.pagePath !== activePathname
            ) {
                setFeedback(
                    "Diimpor dari halaman lain, periksa isinya",
                    "info",
                );
            }
        } catch (error) {
            setFeedback(
                error instanceof Error
                    ? error.message
                    : "Gagal membaca file catatan.",
                "error",
            );
        } finally {
            target.value = "";
        }
    }

    onDestroy(() => {
        clearTimeout(saveTimeout);
        if (browser) {
            window.removeEventListener('beforeunload', closePopoutOnUnload);
        }
    });

    function closeMenuOutside(event: MouseEvent) {
        const target = event.target as HTMLElement | null;
        if (menuOpen && !target?.closest(".notes-more")) {
            menuOpen = false;
        }
    }

    function handleMenuKeydown(event: KeyboardEvent) {
        if (event.key === "Escape" && menuOpen) {
            // Only the menu closes, not the panel behind it
            event.preventDefault();
            event.stopPropagation();
            menuOpen = false;
            menuButtonEl?.focus();
        }
    }

    function pickFromMenu(action: () => void) {
        menuOpen = false;
        action();
    }

    function handleGlobalKeydown(event: KeyboardEvent) {
        if (!isOpen) return;

        // Shortcut Fullscreen: Alt + Z ATAU Ctrl + Shift + F
        const isAltZ = event.altKey && event.key.toLowerCase() === 'z';
        const isCtrlShiftF = (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'f';
        
        if (isAltZ || isCtrlShiftF) {
            event.preventDefault();
            toggleFullscreen();
            return;
        }

        // Shortcut Mode Kode/Catatan: Ctrl + M
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'm') {
            event.preventDefault();
            toggleEditorMode();
            return;
        }

        // Shortcut Keluar Fullscreen: ESC
        if (event.key === 'Escape' && isFullscreen) {
            event.preventDefault();
            event.stopPropagation();
            isFullscreen = false;
            focusEditor();
        }
    }
</script>

<svelte:window onkeydown={handleGlobalKeydown} onclick={closeMenuOutside} />

<!-- Button in the top strip -->
{#if !overridePathname}
<button
    bind:this={toggleButtonEl}
    class="notes-toggle"
    class:open={isOpen}
    onclick={togglePanel}
    aria-expanded={isOpen}
    aria-controls={panelId}
    title="Ctrl+."
>
    Catatan
</button>
{/if}

<!-- Notes Panel -->
<aside
    id={panelId}
    class="notes-panel"
    class:open={isOpen}
    class:fullscreen={isFullscreen}
    class:is-resizing={isResizing}
    class:is-popout={!!overridePathname}
    style="--panel-width: {panelWidth}px;"
    aria-label="Catatan pribadi"
    aria-hidden={!isOpen}
    inert={!isOpen}
>
    {#if !isFullscreen && !overridePathname}
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <div
            class="resize-handle"
            onmousedown={startResize}
            role="separator"
            aria-orientation="vertical"
            aria-label="Geser untuk mengubah lebar panel catatan">
        </div>
    {/if}
    <div class="notes-header">
        <h3 id="notes-panel-title">Catatan</h3>

        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="notes-more" onkeydown={handleMenuKeydown}>
            <button
                bind:this={menuButtonEl}
                class="icon-btn"
                onclick={() => (menuOpen = !menuOpen)}
                aria-label="Menu catatan"
                aria-expanded={menuOpen}
            >
                <ThemeIcon name="more" size={18} />
            </button>

            {#if menuOpen}
                <div class="notes-menu">
                    <div class="mode-switch" role="group" aria-label="Mode editor">
                        <button
                            class:active={editorMode === "notes"}
                            onclick={() => (editorMode = "notes")}
                            aria-pressed={editorMode === "notes"}
                            title="Ctrl+M"
                        >
                            Teks
                        </button>
                        <button
                            class:active={editorMode === "code"}
                            onclick={() => (editorMode = "code")}
                            aria-pressed={editorMode === "code"}
                            title="Ctrl+M"
                        >
                            Kode
                        </button>
                    </div>

                    {#if editorMode === "code"}
                        <label class="language-picker">
                            <span>Bahasa</span>
                            <select bind:value={codeLanguage}>
                                <option value="javascript">JavaScript</option>
                                <option value="typescript">TypeScript</option>
                                <option value="python">Python</option>
                                <option value="json">JSON</option>
                            </select>
                        </label>
                    {/if}

                    <button class="menu-item" onclick={() => pickFromMenu(toggleFullscreen)}>
                        <span>{isFullscreen ? "Kecilkan" : "Layar penuh"}</span>
                        <kbd>Alt+Z</kbd>
                    </button>
                    {#if !overridePathname}
                        <button class="menu-item" onclick={() => pickFromMenu(popoutNotes)}>Jendela baru</button>
                    {/if}
                    <button class="menu-item" onclick={() => pickFromMenu(openImportDialog)}>Impor</button>
                    <button class="menu-item" onclick={() => pickFromMenu(exportNotes)}>Ekspor</button>
                    {#if notes.length > 0}
                        <button class="menu-item danger" onclick={() => pickFromMenu(clearNotes)}>Hapus catatan</button>
                    {/if}
                </div>
            {/if}
        </div>

        {#if !overridePathname}
            <button class="icon-btn" onclick={closePanel} aria-label="Tutup catatan">
                <ThemeIcon name="close" size={18} />
            </button>
        {/if}

        <input
            bind:this={importInputEl}
            class="import-input"
            type="file"
            accept="application/json"
            onchange={importNotes}
        />
    </div>

    <div class="notes-body">
        <div class="notes-editor" bind:this={editorHostEl} data-mode={editorMode}></div>
    </div>

    <div class="notes-footer">
        <p class="notes-status {feedback ? feedbackTone : ''}" role="status" aria-live="polite">
            {#if isSaving}
                Menyimpan
            {:else if feedback}
                {feedback}
            {:else if lastSaved || notes.length > 0}
                Tersimpan di browser ini
            {:else}
                Belum ada catatan
            {/if}
        </p>

        {#if isFullscreen}
            <div class="typing-meter {typingState}" role="group" aria-label="Ketikan per detik">
                <span class="typing-track" aria-hidden="true">
                    <span class="typing-fill" style={`--typing-fill:${typingFillWidth}%;`}></span>
                </span>
                <span class="typing-score">{typingRateLabel}</span>
            </div>
        {/if}
    </div>
</aside>

<!-- Backdrop: behind the sheet on phones, behind the editor in full screen -->
{#if isOpen}
    <button
        class="notes-backdrop"
        class:fullscreen={isFullscreen}
        onclick={togglePanel}
        aria-label="Tutup catatan"
        tabindex="-1"
    ></button>
{/if}

<style>
    .notes-toggle {
        position: fixed;
        top: 10px;
        right: calc(var(--inset-right, 0px) + 20px);
        z-index: 90;
        min-height: 40px;
        padding: 0 16px;
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        background: var(--color-surface);
        color: var(--color-ink);
        font-size: 0.875rem;
        transition: right 0.2s ease;
    }

    .notes-toggle:hover {
        border-color: var(--color-note-lines);
    }

    .notes-toggle.open {
        background: var(--color-surface-muted);
    }

    /* ===== Panel ===== */
    .notes-panel {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        z-index: 100;
        box-sizing: border-box;
        width: var(--panel-width, 320px);
        display: flex;
        flex-direction: column;
        background: var(--color-surface);
        color: var(--color-ink);
        border-left: 1px solid var(--color-line);
        transform: translateX(100%);
        transition: transform 0.2s ease;
    }

    .notes-panel.open {
        transform: none;
    }

    .notes-panel.is-popout {
        position: static;
        width: 100%;
        height: 100vh;
        border-left: 0;
    }

    .notes-panel.fullscreen:not(.is-popout) {
        inset: 0.75rem;
        width: auto;
        border: 1px solid var(--color-line);
        border-radius: 20px;
        box-shadow: var(--shadow-float);
        z-index: 200;
    }

    .resize-handle {
        position: absolute;
        top: 0;
        bottom: 0;
        left: -4px;
        width: 8px;
        cursor: ew-resize;
        z-index: 2;
    }

    .resize-handle:hover,
    .notes-panel.is-resizing .resize-handle {
        background: var(--color-line);
    }

    .notes-header {
        display: flex;
        align-items: center;
        padding: 6px 8px 6px 16px;
    }

    .notes-header h3 {
        flex: 1;
        margin: 0;
        font-size: 1.0625rem;
    }

    .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: var(--radius);
        background: none;
        color: var(--color-ink);
    }

    .icon-btn:hover {
        background: var(--color-surface-soft);
    }

    /* ===== Menu ===== */
    .notes-more {
        position: relative;
    }

    .notes-menu {
        position: absolute;
        top: 48px;
        right: 0;
        z-index: 3;
        box-sizing: border-box;
        width: 220px;
        display: flex;
        flex-direction: column;
        padding: 8px;
        border: 1px solid var(--color-line);
        border-radius: 12px;
        background: var(--color-surface);
        box-shadow: var(--shadow-float);
    }

    .mode-switch {
        display: flex;
        gap: 3px;
        margin-bottom: 6px;
        padding: 3px;
        border-radius: 9px;
        background: var(--color-surface-muted);
    }

    .mode-switch button {
        flex: 1;
        min-height: 34px;
        padding: 0;
        border: 0;
        border-radius: 7px;
        background: none;
        color: var(--color-ink-muted);
        font-size: 0.8125rem;
    }

    .mode-switch button.active {
        background: var(--color-surface);
        color: var(--color-ink);
        box-shadow: 0 0 0 1px var(--color-line);
    }

    .language-picker {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 2px 8px 8px;
        font-size: 0.875rem;
    }

    .language-picker select {
        min-width: 0;
        padding: 6px 8px;
        border: 1px solid var(--color-line);
        border-radius: 8px;
        background: var(--color-surface-elevated);
        font-size: 0.8125rem;
    }

    .menu-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 40px;
        padding: 0 8px;
        border: 0;
        border-radius: 8px;
        background: none;
        color: var(--color-ink);
        font-size: 0.875rem;
        text-align: left;
    }

    .menu-item:hover {
        background: var(--color-surface-soft);
    }

    .menu-item.danger {
        color: var(--color-status-warning-text);
    }

    .menu-item kbd {
        font: 0.75rem var(--font-mono);
        color: var(--color-ink-soft);
    }

    .import-input {
        display: none;
    }

    /* ===== Editor ===== */
    .notes-body {
        flex: 1;
        min-height: 0;
        overflow: hidden;
        padding: 0 12px;
    }

    .notes-editor {
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        min-height: 0;
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        overflow: hidden;
        background: var(--color-surface-elevated);
    }

    .notes-editor :global(.cm-editor) {
        height: 100%;
        background: transparent;
        color: var(--color-ink);
    }

    .notes-editor :global(.cm-scroller) {
        height: 100%;
        background: transparent;
    }

    .notes-editor :global(.cm-gutters) {
        background: var(--color-surface-soft);
        border: none;
        color: var(--color-ink-soft);
    }

    .notes-editor :global(.cm-content) {
        min-height: 100%;
        padding: 12px 14px 25vh;
        caret-color: var(--color-ink);
    }

    .notes-editor[data-mode="notes"] :global(.cm-content) {
        font-family: var(--font-body);
        font-size: 1rem;
        line-height: 1.7;
    }

    .notes-editor[data-mode="notes"] :global(.cm-gutters) {
        display: none;
    }

    .notes-editor[data-mode="notes"] :global(.cm-activeLine),
    .notes-editor[data-mode="notes"] :global(.cm-activeLineGutter) {
        background: transparent;
        border: none;
    }

    .notes-editor[data-mode="code"] :global(.cm-content) {
        font-family: var(--font-mono);
        font-size: 0.875rem;
        line-height: 1.65rem;
    }

    .notes-editor :global(.cm-focused) {
        outline: none;
    }

    .notes-editor:focus-within {
        border-color: var(--color-ink);
    }

    .notes-editor :global(.cm-activeLine),
    .notes-editor :global(.cm-activeLineGutter) {
        background: var(--color-surface-soft);
    }

    .notes-editor :global(.cm-selectionBackground) {
        background: var(--color-status-info-soft) !important;
    }

    .notes-editor :global(.cm-cursor) {
        border-left-color: var(--color-ink);
    }

    /* ===== Status ===== */
    .notes-footer {
        display: flex;
        align-items: center;
        gap: 16px;
        min-height: 44px;
        padding: 0 16px;
    }

    .notes-status {
        margin: 0;
        font-size: 0.8125rem;
        line-height: 1.4;
        color: var(--color-ink-soft);
    }

    .notes-status.success {
        color: var(--color-status-success-text);
    }

    .notes-status.error {
        color: var(--color-status-warning-text);
    }

    .typing-meter {
        --meter: var(--color-note-lines);
        flex: 1;
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
    }

    .typing-meter.warm {
        --meter: var(--color-status-done);
    }

    .typing-meter.active {
        --meter: var(--color-status-wip);
    }

    .typing-meter.overdrive {
        --meter: var(--color-status-important);
    }

    .typing-track {
        flex: 1;
        height: 4px;
        border-radius: 99px;
        overflow: hidden;
        background: var(--color-surface-muted);
    }

    .typing-fill {
        display: block;
        height: 100%;
        width: var(--typing-fill);
        background: var(--meter);
        transition: width 180ms ease;
    }

    .typing-score {
        font: 0.8125rem var(--font-mono);
        color: var(--color-ink-soft);
        white-space: nowrap;
    }

    .notes-backdrop {
        display: none;
        border: 0;
    }

    .notes-backdrop.fullscreen {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 180;
        background: rgba(28, 29, 27, 0.36);
    }

    /* ===== Phone: a sheet from the bottom ===== */
    @media (max-width: 768px) {
        .notes-toggle {
            top: 6px;
            right: 8px;
            min-height: 44px;
            padding: 0 12px;
            border-color: transparent;
            background: none;
        }

        .notes-panel:not(.is-popout, .fullscreen) {
            top: auto;
            left: 0;
            width: 100%;
            height: 85vh;
            height: 85dvh;
            padding-bottom: env(safe-area-inset-bottom);
            border-left: 0;
            border-radius: 20px 20px 0 0;
        }

        .notes-panel.open:not(.is-popout) {
            box-shadow: var(--shadow-float);
        }

        .notes-panel:not(.is-popout, .open) {
            transform: translateY(100%);
        }

        .notes-panel.fullscreen:not(.is-popout) {
            inset: 0;
            border: 0;
            border-radius: 0;
        }

        .resize-handle,
        .menu-item kbd {
            display: none;
        }

        .mode-switch button,
        .menu-item {
            min-height: 44px;
        }

        .notes-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 99;
            background: rgba(28, 29, 27, 0.36);
        }
    }
</style>
