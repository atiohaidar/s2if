<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import { browser } from '$app/environment';
    import { Video } from 'lucide-svelte';
    import type { Snippet } from 'svelte';

    /**
     * VideoSyncArticle — Reusable wrapper that enables bidirectional sync
     * between an embedded YouTube video (via VideoSidebar) and note sections.
     *
     * Usage:
     *   1. Wrap your note content with <VideoSyncArticle {sectionMap}>
     *   2. Inside, add data-section-id="..." to any div wrapping a NoteSection
     *   3. The component auto-highlights the active section, scrolls to it,
     *      and shows a floating re-sync button when the user scrolls away.
     *
     * Example:
     *   <VideoSyncArticle sectionMap={[
     *       { id: 'intro', startSeconds: 0, endSeconds: 120 },
     *       { id: 'main', startSeconds: 121, endSeconds: 500 },
     *   ]}>
     *       <div data-section-id="intro">
     *           <NoteSection title="Introduction">...</NoteSection>
     *       </div>
     *       <div data-section-id="main">
     *           <NoteSection title="Main Content">...</NoteSection>
     *       </div>
     *   </VideoSyncArticle>
     */

    interface SectionMapping {
        id: string;
        startSeconds: number;
        endSeconds: number;
    }

    interface Props {
        sectionMap: SectionMapping[];
        children: Snippet;
    }

    let { sectionMap, children }: Props = $props();

    let wrapperEl: HTMLDivElement;
    let activeSection = $state<string | null>(null);
    let userScrolledAway = $state(false);
    let lastScrollTime = 0;
    let isAutoScrolling = false;

    /** Find which section corresponds to the current video time */
    function findActiveSection(seconds: number): string | null {
        for (const s of sectionMap) {
            if (seconds >= s.startSeconds && seconds <= s.endSeconds) return s.id;
        }
        return null;
    }

    /** Update DOM highlight classes (no Svelte bindings needed in pages) */
    function updateHighlight(newId: string | null) {
        if (!wrapperEl) return;
        // Remove old highlight
        const prev = wrapperEl.querySelector('.video-highlight');
        prev?.classList.remove('video-highlight');
        // Add new highlight
        if (newId) {
            const el = wrapperEl.querySelector(`[data-section-id="${newId}"]`);
            el?.classList.add('video-highlight');
        }
    }

    /** Smooth-scroll to the active section element */
    function scrollToSection(sectionId: string) {
        if (!wrapperEl) return;
        const el = wrapperEl.querySelector(`[data-section-id="${sectionId}"]`);
        if (!el) return;

        // Skip if already visible in viewport
        const rect = el.getBoundingClientRect();
        const inView = rect.top >= 0 && rect.top <= window.innerHeight * 0.6;
        if (inView) return;

        isAutoScrolling = true;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => { isAutoScrolling = false; }, 800);
    }

    /** Handle video-tick events from VideoSidebar */
    function handleVideoTick(e: Event) {
        const { seconds, autoScroll } = (e as CustomEvent).detail;
        const newSection = findActiveSection(seconds);

        if (newSection && newSection !== activeSection) {
            activeSection = newSection;
            updateHighlight(newSection);

            if (autoScroll && !userScrolledAway) {
                scrollToSection(newSection);
            }
        }
    }

    /** Detect manual scroll → pause auto-scroll */
    function handleUserScroll() {
        if (isAutoScrolling || !activeSection) return;
        const now = Date.now();
        if (now - lastScrollTime < 100) return;
        lastScrollTime = now;
        userScrolledAway = true;
    }

    /** Re-sync button: scroll to current section and re-enable auto-scroll */
    function resyncToVideo() {
        userScrolledAway = false;
        if (activeSection) scrollToSection(activeSection);
    }

    onMount(() => {
        if (!browser) return;
        document.addEventListener('video-tick', handleVideoTick);
        window.addEventListener('scroll', handleUserScroll, { passive: true });
    });

    onDestroy(() => {
        if (!browser) return;
        document.removeEventListener('video-tick', handleVideoTick);
        window.removeEventListener('scroll', handleUserScroll);
    });
</script>

<div bind:this={wrapperEl} class="video-sync-wrapper">
    {@render children()}
</div>

<!-- Floating re-sync HUD (appears when user scrolls away while video is playing) -->
{#if userScrolledAway && activeSection}
    <button class="resync-fab" onclick={resyncToVideo}>
        <Video size={14} />
        <span>Ikuti video</span>
    </button>
{/if}

<style>
    .video-sync-wrapper {
        /* Transparent wrapper, no visual impact on layout */
        display: contents;
    }

    /* ── Section the video is at ── */
    .video-sync-wrapper :global([data-section-id]) {
        margin: 0 -12px;
        padding: 0 12px;
        border-radius: var(--radius);
        transition: background-color 0.4s ease;
    }

    .video-sync-wrapper :global(.video-highlight) {
        background-color: var(--color-surface-soft);
    }

    /* ── Floating re-sync button, above the topic bar ── */
    .resync-fab {
        position: fixed;
        bottom: calc(92px + env(safe-area-inset-bottom));
        left: 50%;
        transform: translateX(-50%);
        z-index: 95;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
        padding: 0 18px;
        border: 0;
        border-radius: 99px;
        background: var(--color-inverse);
        color: var(--color-on-inverse);
        font-size: 0.875rem;
        box-shadow: var(--shadow-float);
    }
</style>
