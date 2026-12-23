<script lang="ts">
    import "../app.css";
    import Sidebar from "$lib/components/Sidebar.svelte";
    import TopicBar from "$lib/components/TopicBar.svelte";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";
    import NotesPanel from "$lib/components/NotesPanel.svelte";
    import InlineAnnotator from "$lib/components/InlineAnnotator.svelte";
    import { browser } from "$app/environment";
    import { onDestroy, onMount } from "svelte";
    import { page } from "$app/state";

    let { children } = $props();
    const sidebarDesktopKey = "s2if-sidebar-open-desktop";
    const sidebarMobileKey = "s2if-sidebar-open-mobile";

    // Start closed to avoid hydration mismatch, then check on mount
    let sidebarOpen = $state(false);
    let notesOpen = $state(false);
    let theme = $state<"light" | "dark">("light");
    let mounted = $state(false);
    let previousSidebarOpen = false;
    let sidebarToggleEl = $state<HTMLButtonElement | null>(null);
    let sidebarEl = $state<HTMLElement | null>(null);
    let mainContentEl = $state<HTMLElement | null>(null);
    let detachKeydownListener: (() => void) | null = null;
    let detachResizeListener: (() => void) | null = null;

    function isDesktopViewport(): boolean {
        return window.innerWidth > 768;
    }

    function getSidebarStorageKey(isDesktop: boolean): string {
        return isDesktop ? sidebarDesktopKey : sidebarMobileKey;
    }

    function getDefaultSidebarState(isDesktop: boolean): boolean {
        return isDesktop;
    }

    function readStoredSidebarState(isDesktop: boolean): boolean {
        if (!browser) {
            return getDefaultSidebarState(isDesktop);
        }

        const raw = localStorage.getItem(getSidebarStorageKey(isDesktop));
        if (raw === "true") {
            return true;
        }

        if (raw === "false") {
            return false;
        }

        return getDefaultSidebarState(isDesktop);
    }

    function setSidebarOpen(next: boolean): void {
        sidebarOpen = next;

        if (!browser) {
            return;
        }

        localStorage.setItem(getSidebarStorageKey(isDesktopViewport()), String(next));
    }

    function getFocusableElements(container: HTMLElement): HTMLElement[] {
        return Array.from(
            container.querySelectorAll<HTMLElement>(
                "a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex='-1'])",
            ),
        ).filter((el) => !el.hasAttribute("disabled") && !el.getAttribute("aria-hidden"));
    }

    function trapFocusInSidebar(event: KeyboardEvent): void {
        if (!sidebarOpen || !sidebarEl || isDesktopViewport()) {
            return;
        }

        const focusable = getFocusableElements(sidebarEl);
        if (focusable.length === 0) {
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
            return;
        }

        if (event.shiftKey && active === first) {
            event.preventDefault();
            last.focus();
        }
    }

    onMount(() => {
        const storedTheme = browser ? localStorage.getItem("s2if-theme") : null;
        theme = storedTheme === "dark" ? "dark" : "light";
        document.documentElement.dataset.theme = theme;

        // Only check window size after mount (client-side only)
        let wasDesktop = isDesktopViewport();
        sidebarOpen = readStoredSidebarState(wasDesktop);
        mounted = true;

        const handleKeydown = (event: KeyboardEvent) => {
            if (event.key === "Tab") {
                trapFocusInSidebar(event);
                return;
            }

            // Shortcut Buka/Tutup Sidebar (Ctrl + B)
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
                event.preventDefault();
                toggleSidebar();
                return;
            }

            // Shortcut Buka/Tutup Catatan Pribadi (Ctrl + .)
            if ((event.ctrlKey || event.metaKey) && event.key === ".") {
                event.preventDefault();
                toggleNotes();
                return;
            }

            if (event.key !== "Escape" || event.defaultPrevented) {
                return;
            }

            const target = event.target as HTMLElement | null;
            if (target?.closest("input, textarea, select, [contenteditable='true']")) {
                return;
            }

            if (!notesOpen && !sidebarOpen) {
                return;
            }

            if (notesOpen) {
                notesOpen = false;
            }

            if (sidebarOpen) {
                setSidebarOpen(false);
            }
        };

        const handleResize = () => {
            const isDesktop = isDesktopViewport();
            if (isDesktop === wasDesktop) {
                return;
            }

            sidebarOpen = readStoredSidebarState(isDesktop);
            wasDesktop = isDesktop;
        };

        document.addEventListener("keydown", handleKeydown);
        window.addEventListener("resize", handleResize);

        // Coordinate with VideoSidebar: close NotesPanel when video opens
        const handleVideoSidebar = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.open && notesOpen) {
                notesOpen = false;
            }
        };
        document.addEventListener('videosidebar', handleVideoSidebar);

        detachKeydownListener = () => {
            document.removeEventListener("keydown", handleKeydown);
        };
        detachResizeListener = () => {
            window.removeEventListener("resize", handleResize);
            document.removeEventListener('videosidebar', handleVideoSidebar);
        };
    });

    onDestroy(() => {
        detachKeydownListener?.();
        detachResizeListener?.();
    });

    $effect(() => {
        if (!mounted || !mainContentEl) {
            return;
        }

        if (sidebarOpen && !isDesktopViewport()) {
            mainContentEl.setAttribute("inert", "");
            return;
        }

        mainContentEl.removeAttribute("inert");
    });

    $effect(() => {
        if (!mounted || previousSidebarOpen === sidebarOpen) {
            return;
        }

        if (sidebarOpen) {
            queueMicrotask(() => {
                const focusTarget = sidebarEl?.querySelector(
                    "a, button, [tabindex]:not([tabindex='-1'])",
                ) as HTMLElement | null;
                focusTarget?.focus();
            });
        } else {
            queueMicrotask(() => {
                sidebarToggleEl?.focus();
            });
        }

        previousSidebarOpen = sidebarOpen;
    });

    function toggleSidebar() {
        setSidebarOpen(!sidebarOpen);
    }

    function closeSidebar() {
        setSidebarOpen(false);
    }

    function handleSidebarClick(event: MouseEvent): void {
        if (isDesktopViewport()) {
            return;
        }

        const target = event.target as HTMLElement | null;
        if (!target?.closest("a[href]")) {
            return;
        }

        setSidebarOpen(false);
    }

    function toggleNotes() {
        notesOpen = !notesOpen;
        if (notesOpen && browser) {
            document.dispatchEvent(new CustomEvent('notespanel-open'));
        }
    }

    function toggleTheme() {
        theme = theme === "light" ? "dark" : "light";
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("s2if-theme", theme);
    }
</script>

{#if page.url.pathname.includes('-popout')}
    {@render children()}
{:else}
    <div
        class="app-container"
        class:sidebar-open={sidebarOpen}
        class:notes-open={notesOpen}
    >
        <button
            bind:this={sidebarToggleEl}
            class="sidebar-toggle"
            onclick={toggleSidebar}
            aria-label={sidebarOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={sidebarOpen}
            aria-controls="primary-sidebar"
        >
            <ThemeIcon name="menu" size={18} />
        </button>

        {#if sidebarOpen}
            <button
                class="sidebar-backdrop"
                onclick={closeSidebar}
                aria-label="Tutup menu"
                tabindex="-1"
            ></button>
        {/if}

        <!-- Menu: a panel on wide screens, a sheet from the bottom on phones -->
        <aside
            bind:this={sidebarEl}
            id="primary-sidebar"
            class="sidebar"
            class:open={sidebarOpen}
            aria-hidden={!sidebarOpen}
            inert={!sidebarOpen}
            aria-label="Navigasi utama"
            onclick={handleSidebarClick}
        >
            <Sidebar theme={theme} onToggleTheme={toggleTheme} onClose={closeSidebar} />
        </aside>

        <!-- Main Content Area -->
        <main bind:this={mainContentEl} class="main-content">
            <!-- The menu, Video and Catatan buttons float above this strip -->
            <div class="top-bar"></div>
            <div class="notebook-page">
                {@render children()}
            </div>
            <TopicBar />
        </main>

        <!-- Notes Panel (Right side) -->
        <NotesPanel bind:isOpen={notesOpen} onToggle={toggleNotes} />
        <InlineAnnotator />
    </div>
{/if}

<style>
    /* Space taken by an open panel; the floating buttons use it too */
    .app-container {
        --inset-left: 0px;
        --inset-right: 0px;
        display: flex;
        min-height: 100vh;
    }

    @media (min-width: 769px) {
        .app-container.sidebar-open {
            --inset-left: 280px;
        }

        .app-container.notes-open {
            --inset-right: var(--notes-width, 320px);
        }

        /* Attribute set on body by VideoSidebar */
        :global(body[data-video-sidebar-open]) .app-container {
            --inset-right: 340px;
        }
    }

    .main-content {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        margin-left: var(--inset-left);
        margin-right: var(--inset-right);
        transition:
            margin-left 0.2s ease,
            margin-right 0.2s ease;
    }

    .notebook-page {
        flex: 1;
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
    }

    .top-bar {
        position: sticky;
        top: 0;
        z-index: 40;
        flex: none;
        height: var(--top-bar);
        background: var(--color-paper);
    }

    .sidebar-toggle {
        position: fixed;
        top: 8px;
        left: calc(var(--inset-left) + 12px);
        z-index: 90;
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
        transition: left 0.2s ease;
    }

    .sidebar-toggle:hover {
        background: var(--color-surface-soft);
    }

    .sidebar {
        position: fixed;
        left: 0;
        top: 0;
        bottom: 0;
        z-index: 100;
        box-sizing: border-box;
        width: 280px;
        overflow-y: auto;
        overscroll-behavior: contain;
        background: var(--color-surface);
        border-right: 1px solid var(--color-line);
        transform: translateX(-100%);
        transition: transform 0.2s ease;
    }

    .sidebar.open {
        transform: none;
    }

    .sidebar-backdrop {
        display: none;
    }

    @media (max-width: 768px) {
        .sidebar-toggle {
            top: 6px;
            left: 6px;
        }

        .sidebar {
            top: auto;
            right: 0;
            width: 100%;
            max-height: 85vh;
            max-height: 85dvh;
            padding-bottom: env(safe-area-inset-bottom);
            border-right: 0;
            border-radius: 20px 20px 0 0;
            transform: translateY(100%);
        }

        .sidebar.open {
            box-shadow: var(--shadow-float);
            transform: none;
        }

        .sidebar-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 99;
            min-height: 0;
            border: 0;
            background: rgba(28, 29, 27, 0.36);
        }
    }
</style>
