<script lang="ts">
    import { onMount, onDestroy, tick } from 'svelte';
    import { browser } from '$app/environment';
    import { base } from '$app/paths';
    import { X, Play, Pause } from 'lucide-svelte';
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    /**
     * VideoSidebar — Reusable collapsible sidebar with an embedded YouTube player
     * and interactive chapter timeline.
     *
     * Uses a custom event 'videosidebar' on document to coordinate with
     * the NotesPanel (they share the right-side space and auto-close each other).
     *
     * Usage:
     *   <VideoSidebar bind:this={ref} videoId="Ex0nhOPzLIs" {chapters} />
     */

    interface Chapter {
        title: string;
        time: string;
        seconds: number;
    }

    interface Props {
        videoId: string;
        chapters?: Chapter[];
    }

    let { videoId, chapters = [] }: Props = $props();

    let isOpen = $state(false);
    let player: any = $state(null);
    let playerReady = $state(false);
    let initialized = $state(false);
    let activeChapterIdx = $state(0);
    let isPlaying = $state(false);
    let autoScrollEnabled = $state(true);
    let trackInterval: ReturnType<typeof setInterval> | null = null;
    let chapterListRef: HTMLUListElement | null = $state(null);

    let isDetached = $state(false);
    let popoutWindow: Window | null = null;
    let syncChannel: BroadcastChannel | null = null;

    const playerContainerId = $derived(`yt-player-${videoId}`);

    /* ── Coordinate with NotesPanel ── */
    function notifyLayout(open: boolean) {
        if (!browser) return;
        // Dispatch event so +layout.svelte can close NotesPanel
        document.dispatchEvent(new CustomEvent('videosidebar', { detail: { open } }));
        // Also set a body attribute so layout CSS can add margin-right
        document.body.toggleAttribute('data-video-sidebar-open', open);
    }

    /* ── Public API ── */

    export function open() {
        isOpen = true;
        notifyLayout(true);
        if (!initialized) initOnFirstOpen();
    }

    export function close() {
        isOpen = false;
        notifyLayout(false);
    }

    export function toggle() {
        if (isOpen) { close(); } else { open(); }
    }

    export function seekTo(seconds: number) {
        if (isDetached && syncChannel) {
            syncChannel.postMessage({ type: 'seekTo', seconds });
            return;
        }

        if (!isOpen) open();
        const attempt = () => {
            if (player && playerReady) {
                player.seekTo(seconds, true);
                player.playVideo();
            } else {
                setTimeout(attempt, 200);
            }
        };
        tick().then(attempt);
    }

    /* ── Internal ── */

    function closePopoutOnUnload() {
        popoutWindow?.close();
    }

    function popoutVideo() {
        isDetached = true;
        close(); // Tutup panel sidebar agar catatan melebar penuh
        
        if (browser) {
            // Simpan chapters ke sessionStorage agar bisa diakses oleh popup
            sessionStorage.setItem('popout-chapters-' + videoId, JSON.stringify(chapters));
            
            popoutWindow = window.open(
                `${base}/video-popout?videoId=${videoId}`,
                `VideoPopout-${videoId}`,
                'width=850,height=600,menubar=no,toolbar=no,location=no,status=no'
            );

            // DETECT POPUP BLOCKER
            if (!popoutWindow || popoutWindow.closed || typeof popoutWindow.closed === 'undefined') {
                isDetached = false;
                alert("Browser memblokir jendela baru. Izinkan pop-up untuk situs ini, lalu coba lagi.");
                return;
            }

            // AUTO CLOSE ON PARENT UNLOAD
            window.addEventListener('beforeunload', closePopoutOnUnload);

            // Inisialisasi BroadcastChannel komunikasi (Namespaced by videoId!)
            if (!syncChannel) {
                syncChannel = new BroadcastChannel('s2if-video-sync-' + videoId);
                syncChannel.onmessage = (event) => {
                    if (event.data.type === 'tick') {
                        // Teruskan ke notes component lewat custom event yang sudah ada!
                        document.dispatchEvent(new CustomEvent('video-tick', {
                            detail: { seconds: event.data.seconds, autoScroll: autoScrollEnabled }
                        }));
                    }
                };
            }

            // Monitor penutupan pop-out window
            const checkClosed = setInterval(() => {
                if (!popoutWindow || popoutWindow.closed) {
                    clearInterval(checkClosed);
                    reattachVideo();
                }
            }, 1000);
        }
    }

    function reattachVideo() {
        isDetached = false;
        if (popoutWindow) {
            popoutWindow.close();
            popoutWindow = null;
        }
        if (syncChannel) {
            syncChannel.close();
            syncChannel = null;
        }
        if (browser) {
            window.removeEventListener('beforeunload', closePopoutOnUnload);
        }
    }

    function initOnFirstOpen() {
        if (!browser || initialized) return;
        initialized = true;
        loadPlayer();
    }

    function loadPlayer() {
        const win = window as any;

        function createPlayer() {
            const el = document.getElementById(playerContainerId);
            if (!el) { setTimeout(createPlayer, 100); return; }
            player = new win.YT.Player(playerContainerId, {
                videoId,
                playerVars: { playsinline: 1, rel: 0, modestbranding: 1, origin: window.location.origin },
                events: {
                    onReady: () => { playerReady = true; },
                    onStateChange: (e: any) => { isPlaying = e.data === 1; }
                }
            });
        }

        if (win.YT?.Player) {
            createPlayer();
        } else {
            if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
                const tag = document.createElement('script');
                tag.src = 'https://www.youtube.com/iframe_api';
                document.head.appendChild(tag);
            }
            const prev = win.onYouTubeIframeAPIReady;
            win.onYouTubeIframeAPIReady = () => { prev?.(); createPlayer(); };
        }
    }

    function updateActiveChapter() {
        if (!player || !playerReady || typeof player.getCurrentTime !== 'function') return;
        try {
            const t = player.getCurrentTime();
            let newIdx = activeChapterIdx;
            for (let i = chapters.length - 1; i >= 0; i--) {
                if (t >= chapters[i].seconds) { newIdx = i; break; }
            }
            
            if (newIdx !== activeChapterIdx) {
                activeChapterIdx = newIdx;
                if (browser && chapterListRef) {
                    const activeLi = chapterListRef.children[activeChapterIdx] as HTMLElement;
                    if (activeLi) {
                        activeLi.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }
            }

            // Dispatch tick event for bidirectional sync
            if (browser && isOpen) {
                document.dispatchEvent(new CustomEvent('video-tick', {
                    detail: { seconds: t, autoScroll: autoScrollEnabled }
                }));
            }
        } catch { /* player not ready */ }
    }

    function handleChapterClick(seconds: number) {
        if (isDetached && syncChannel) {
            syncChannel.postMessage({ type: 'seekTo', seconds });
        } else if (player && playerReady) {
            player.seekTo(seconds, true);
            player.playVideo();
        }
    }

    function togglePlayPause() {
        if (!player || !playerReady) return;
        if (player.getPlayerState() === 1) { player.pauseVideo(); }
        else { player.playVideo(); }
    }

    // Listen for NotesPanel opening → close ourselves
    function handleNotesPanelEvent() {
        if (isOpen) {
            isOpen = false;
            notifyLayout(false);
        }
    }

    onMount(() => {
        if (!browser) return;
        trackInterval = setInterval(updateActiveChapter, 500);

        // When NotesPanel opens via Ctrl+., auto-close video sidebar
        document.addEventListener('notespanel-open', handleNotesPanelEvent);
    });

    onDestroy(() => {
        if (trackInterval) clearInterval(trackInterval);
        if (syncChannel) {
            syncChannel.close();
            syncChannel = null;
        }
        if (browser) {
            window.removeEventListener('beforeunload', closePopoutOnUnload);
            document.removeEventListener('notespanel-open', handleNotesPanelEvent);
            document.body.removeAttribute('data-video-sidebar-open');
        }
    });
</script>

<button
    class="video-fab"
    class:open={isOpen}
    onclick={toggle}
    aria-label={isOpen ? "Tutup video" : "Buka video"}
    aria-expanded={isOpen}
>
    Video
</button>

<aside class="video-sidebar" class:open={isOpen} aria-label="Video" inert={!isOpen}>
    <div class="sidebar-inner">
        <div class="sidebar-header">
            <h3 class="sidebar-title">Video</h3>
            <div class="header-actions">
                <button
                    class="icon-btn"
                    onclick={popoutVideo}
                    title="Jendela baru"
                    aria-label="Buka video di jendela baru"
                >
                    <ThemeIcon name="popout" size={16} />
                </button>
                <button class="icon-btn" onclick={close} aria-label="Tutup video">
                    <X size={18} />
                </button>
            </div>
        </div>

        <!-- Player -->
        <div class="player-wrapper">
            {#if isDetached}
                <div class="detached-placeholder">
                    <span>Diputar di jendela lain</span>
                    <button class="reattach-btn" onclick={reattachVideo}>Gabungkan</button>
                </div>
            {:else if initialized}
                <div id={playerContainerId} class="player-embed"></div>
            {/if}
        </div>

        <!-- Mini controls -->
        {#if playerReady}
            <div class="mini-controls">
                <button class="icon-btn" onclick={togglePlayPause} aria-label={isPlaying ? "Jeda" : "Putar"}>
                    {#if isPlaying}<Pause size={16} />{:else}<Play size={16} />{/if}
                </button>
                <span class="now-playing-label">{chapters[activeChapterIdx]?.title ?? ""}</span>
            </div>
        {/if}

        <button
            type="button"
            class="sync-toggle"
            role="switch"
            aria-checked={autoScrollEnabled}
            onclick={() => (autoScrollEnabled = !autoScrollEnabled)}
        >
            <span>Ikuti video</span>
            <span class="track" class:on={autoScrollEnabled}><span class="knob"></span></span>
        </button>

        <!-- Chapters -->
        {#if chapters.length > 0}
            <ul bind:this={chapterListRef} class="chapter-list">
                {#each chapters as chapter, i}
                    <li
                        class:active={i === activeChapterIdx && playerReady}
                        class:passed={i < activeChapterIdx && playerReady}
                    >
                        <button
                            class="chapter-btn"
                            aria-current={i === activeChapterIdx && playerReady}
                            onclick={() => handleChapterClick(chapter.seconds)}
                        >
                            <span class="chapter-time">{chapter.time}</span>
                            <span>{chapter.title}</span>
                        </button>
                    </li>
                {/each}
            </ul>
        {/if}
    </div>
</aside>

<style>
    /* ── Button in the top strip, left of Catatan ── */
    .video-fab {
        position: fixed;
        top: 10px;
        right: calc(var(--inset-right, 0px) + 116px);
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

    .video-fab:hover {
        border-color: var(--color-note-lines);
    }

    .video-fab.open {
        background: var(--color-surface-muted);
    }

    /* ── Panel ── */
    .video-sidebar {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        z-index: 100;
        box-sizing: border-box;
        width: 340px;
        overflow: hidden;
        background: var(--color-surface);
        border-left: 1px solid var(--color-line);
        transform: translateX(100%);
        transition: transform 0.2s ease;
    }

    .video-sidebar.open {
        transform: none;
    }

    .sidebar-inner {
        height: 100%;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
    }

    .sidebar-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 8px 6px 16px;
    }

    .sidebar-title {
        margin: 0;
        font-size: 1.0625rem;
    }

    .header-actions {
        display: flex;
        align-items: center;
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

    /* ── Player ── */
    .player-wrapper {
        aspect-ratio: 16 / 9;
        width: 100%;
        background: var(--color-inverse);
        flex-shrink: 0;
    }

    .player-wrapper :global(iframe) {
        width: 100% !important;
        height: 100% !important;
    }

    .detached-placeholder {
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 1rem;
        color: var(--color-on-inverse);
        font-size: 0.875rem;
        text-align: center;
    }

    .reattach-btn {
        min-height: 40px;
        padding: 0 16px;
        border: 0;
        border-radius: var(--radius);
        background: var(--color-on-inverse);
        color: var(--color-inverse);
        font-size: 0.875rem;
    }

    /* ── Mini controls ── */
    .mini-controls {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 16px 4px 6px;
    }

    .now-playing-label {
        min-width: 0;
        font: 700 0.875rem/1.4 var(--font-display);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    /* ── Sync toggle ── */
    .sync-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 44px;
        padding: 0 16px;
        border: 0;
        border-bottom: 1px solid var(--color-line);
        background: none;
        color: var(--color-ink);
        font-size: 0.875rem;
    }

    .track {
        box-sizing: border-box;
        width: 38px;
        height: 22px;
        padding: 2px;
        border-radius: 99px;
        background: var(--color-note-lines);
    }

    .track.on {
        background: var(--color-status-done);
    }

    .knob {
        display: block;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: var(--color-surface);
        transition: transform 0.15s ease;
    }

    .track.on .knob {
        transform: translateX(16px);
    }

    /* ── Chapters ── */
    .chapter-list {
        flex: 1;
        overflow-y: auto;
        margin: 0;
        padding: 6px;
        list-style: none;
    }

    .chapter-list li {
        margin: 0;
        padding: 0;
    }

    .chapter-btn {
        display: flex;
        align-items: baseline;
        gap: 12px;
        width: 100%;
        min-height: 40px;
        padding: 9px 10px;
        border: 0;
        border-radius: 8px;
        background: none;
        color: var(--color-ink-muted);
        font: 400 0.875rem/1.45 var(--font-body);
        text-align: left;
    }

    .chapter-btn:hover {
        background: var(--color-surface-soft);
    }

    li.active .chapter-btn {
        background: var(--color-surface-muted);
        color: var(--color-ink);
        font-weight: 600;
    }

    .chapter-time {
        flex: none;
        min-width: 40px;
        font: 500 0.8125rem var(--font-mono);
        color: var(--color-ink-soft);
    }

    li.passed .chapter-time {
        color: var(--color-status-success-text);
    }

    li.active .chapter-time {
        color: inherit;
    }

    /* ── Phone: a sheet from the bottom ── */
    @media (max-width: 768px) {
        .video-fab {
            top: 6px;
            right: 92px;
            padding: 0 10px;
            border-color: transparent;
            background: none;
        }

        .video-sidebar {
            top: auto;
            left: 0;
            width: 100%;
            height: 85vh;
            height: 85dvh;
            border-left: 0;
            border-radius: 20px 20px 0 0;
            transform: translateY(100%);
        }

        .video-sidebar.open {
            box-shadow: var(--shadow-float);
            transform: none;
        }
    }
</style>
