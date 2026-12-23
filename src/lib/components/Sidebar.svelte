<script lang="ts">
    import { curriculum, findSubject } from "$lib/data/content";
    import { STATUS_LABELS } from "$lib/data/constants";
    import { page } from "$app/state";
    import { base } from "$app/paths";
    import { browser } from "$app/environment";
    import { onDestroy, tick } from "svelte";
    import { topicHeader } from "$lib/topic-header.svelte";
    import Sticker from "$lib/components/Sticker.svelte";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    interface OutlineItem {
        id: string;
        text: string;
        level: 2 | 3;
    }

    interface Props {
        theme: "light" | "dark";
        onToggleTheme?: () => void;
        onClose?: () => void;
    }

    let { theme, onToggleTheme, onClose }: Props = $props();

    const semesterStorageKey = "s2if-sidebar-semester-open";

    let semesterOpenMap = $state<Record<string, boolean>>({});
    let outlineItems = $state<OutlineItem[]>([]);
    let activeOutlineId = $state("");
    let outlineCollapsed = $state(false);
    let outlineObserver: IntersectionObserver | null = null;

    const pathSegments = $derived.by(() => {
        const withoutBase = base && page.url.pathname.startsWith(base)
            ? page.url.pathname.slice(base.length)
            : page.url.pathname;

        return withoutBase
            .split("/")
            .map((segment) => segment.trim())
            .filter(Boolean);
    });

    // Where the open topic sits: semester, subject, and the topic before it
    const currentSemester = $derived(
        curriculum.find((entry) => entry.id === pathSegments[0]),
    );
    const currentSubject = $derived(
        findSubject(pathSegments[0] ?? "", pathSegments[1] ?? ""),
    );
    const topicList = $derived(
        (currentSubject?.topics ?? []).slice().sort((left, right) => left.order - right.order),
    );
    const topicIndex = $derived(topicList.findIndex((topic) => topic.id === pathSegments[2]));
    const previousTopic = $derived(topicIndex > 0 ? topicList[topicIndex - 1] : null);

    const showOutline = $derived(pathSegments.length >= 3 && outlineItems.length > 0);

    // Check if current path matches
    function isActive(path: string): boolean {
        const currentPath = page.url.pathname;
        const fullPath = base + path;
        return (
            currentPath === fullPath || currentPath.startsWith(fullPath + "/")
        );
    }

    function isSemesterOpen(semesterId: string): boolean {
        if (semesterId in semesterOpenMap) {
            return semesterOpenMap[semesterId];
        }

        const currentSemesterId = pathSegments[0] ?? "";
        return semesterId === currentSemesterId;
    }

    function toggleSemester(semesterId: string): void {
        semesterOpenMap = {
            ...semesterOpenMap,
            [semesterId]: !isSemesterOpen(semesterId),
        };

        if (browser) {
            localStorage.setItem(semesterStorageKey, JSON.stringify(semesterOpenMap));
        }
    }

    function getDefaultSemesterOpenMap(): Record<string, boolean> {
        const currentSemesterId = pathSegments[0] ?? "";
        const nextState: Record<string, boolean> = {};

        for (const semester of curriculum) {
            nextState[semester.id] = semester.id === currentSemesterId;
        }

        return nextState;
    }

    function sanitizeSemesterOpenMap(raw: unknown): Record<string, boolean> {
        const defaults = getDefaultSemesterOpenMap();
        if (!raw || typeof raw !== "object") {
            return defaults;
        }

        const candidate = raw as Record<string, unknown>;
        const nextState: Record<string, boolean> = { ...defaults };

        for (const semester of curriculum) {
            const value = candidate[semester.id];
            if (typeof value === "boolean") {
                nextState[semester.id] = value;
            }
        }

        return nextState;
    }

    function slugify(value: string): string {
        return value
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, "")
            .trim()
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-") || "section";
    }

    function assignUniqueId(el: HTMLElement, text: string, usedIds: Set<string>): string {
        const preferred = el.id || slugify(text);
        let candidate = preferred;
        let suffix = 2;

        while (true) {
            const existing = document.getElementById(candidate);
            if (!usedIds.has(candidate) && (!existing || existing === el)) {
                break;
            }

            candidate = `${preferred}-${suffix}`;
            suffix += 1;
        }

        el.id = candidate;
        usedIds.add(candidate);
        return candidate;
    }

    function updateActiveFromScroll(): void {
        if (!browser || outlineItems.length === 0) {
            return;
        }

        let currentId = outlineItems[0]?.id ?? "";

        for (const item of outlineItems) {
            const heading = document.getElementById(item.id);
            if (!heading) {
                continue;
            }

            if (heading.getBoundingClientRect().top <= 140) {
                currentId = item.id;
            }
        }

        activeOutlineId = currentId;
    }

    function setupOutlineObserver(): void {
        outlineObserver?.disconnect();
        outlineObserver = null;

        if (!browser || outlineItems.length === 0) {
            return;
        }

        outlineObserver = new IntersectionObserver(
            () => {
                updateActiveFromScroll();
            },
            {
                root: null,
                rootMargin: "-90px 0px -60% 0px",
                threshold: [0, 1],
            },
        );

        for (const item of outlineItems) {
            const heading = document.getElementById(item.id);
            if (heading) {
                outlineObserver.observe(heading);
            }
        }

        updateActiveFromScroll();
    }

    async function rebuildOutline(): Promise<void> {
        if (!browser || pathSegments.length < 3) {
            outlineItems = [];
            activeOutlineId = "";
            outlineObserver?.disconnect();
            outlineObserver = null;
            return;
        }

        await tick();

        const contentRoot = document.querySelector(".main-content .notebook-page");
        if (!contentRoot) {
            outlineItems = [];
            activeOutlineId = "";
            return;
        }

        const headings = Array.from(
            contentRoot.querySelectorAll<HTMLElement>("h2.section-title, .note-section h3"),
        );

        const usedIds = new Set<string>();
        const nextItems: OutlineItem[] = [];

        for (const heading of headings) {
            const text = heading.textContent?.trim() ?? "";
            if (!text) {
                continue;
            }

            const id = assignUniqueId(heading, text, usedIds);
            const level = heading.matches("h2.section-title") ? 2 : 3;

            nextItems.push({ id, text, level });
        }

        outlineItems = nextItems;
        const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ""));
        activeOutlineId = nextItems.some((item) => item.id === hashId)
            ? hashId
            : nextItems[0]?.id ?? "";
        setupOutlineObserver();
    }

    $effect(() => {
        if (!browser) {
            return;
        }

        const stored = localStorage.getItem(semesterStorageKey);
        if (!stored) {
            semesterOpenMap = getDefaultSemesterOpenMap();
            return;
        }

        try {
            const parsed = JSON.parse(stored) as Record<string, boolean>;
            semesterOpenMap = sanitizeSemesterOpenMap(parsed);
        } catch {
            semesterOpenMap = getDefaultSemesterOpenMap();
        }
    });

    $effect(() => {
        page.url.pathname;
        if (!browser) {
            return;
        }

        void rebuildOutline();
    });

    onDestroy(() => {
        outlineObserver?.disconnect();
    });
</script>

<div class="sidebar-content">
    <div class="sidebar-top">
        <a
            href="{base}/"
            class="nav-item"
            class:active={page.url.pathname === base + "/" ||
                page.url.pathname === base}
        >
            <span class="icon"><ThemeIcon name="home" size={18} /></span>
            <span class="label">Beranda</span>
        </a>
        <button type="button" class="sheet-close" onclick={onClose} aria-label="Tutup menu">
            <ThemeIcon name="close" size={18} />
        </button>
    </div>

    {#if currentSubject && topicIndex >= 0}
        <section class="topic-context" aria-label="Topik ini">
            <p class="crumbs">
                {currentSemester?.name} /
                <a href="{base}/{pathSegments[0]}/{pathSegments[1]}">{currentSubject.name}</a>
            </p>
            {#if topicHeader.status || topicHeader.tags.length > 0}
                <div class="tags">
                    {#if topicHeader.status}
                        <Sticker type={topicHeader.status} small>{STATUS_LABELS[topicHeader.status]}</Sticker>
                    {/if}
                    {#each topicHeader.tags as tag}
                        <Sticker type="important" small>{tag}</Sticker>
                    {/each}
                </div>
            {/if}
            {#if previousTopic}
                <a
                    class="previous"
                    href="{base}/{pathSegments[0]}/{pathSegments[1]}/{previousTopic.id}"
                    aria-label="Topik sebelumnya: {previousTopic.name}"
                >
                    <ThemeIcon name="chevron-left" size={14} />
                    <span>{previousTopic.name}</span>
                </a>
            {/if}
        </section>
    {/if}

    <nav class="nav" aria-label="Daftar semester dan mata kuliah">
        {#if showOutline}
            <div class="group">
                <button
                    type="button"
                    class="group-toggle"
                    onclick={() => (outlineCollapsed = !outlineCollapsed)}
                    aria-expanded={!outlineCollapsed}
                >
                    <span>Isi</span>
                    <span class="chevron" class:open={!outlineCollapsed}><ThemeIcon name="chevron-right" size={14} /></span>
                </button>

                {#if !outlineCollapsed}
                    <ul class="outline-list">
                        {#each outlineItems as item}
                            <li>
                                <a
                                    href={`#${item.id}`}
                                    class="outline-item"
                                    class:subheading={item.level === 3}
                                    class:active={activeOutlineId === item.id}
                                    onclick={() => {
                                        activeOutlineId = item.id;
                                    }}
                                >
                                    {item.text}
                                </a>
                            </li>
                        {/each}
                    </ul>
                {/if}
            </div>
        {/if}

        {#each curriculum as semester}
            <div class="group">
                <button
                    type="button"
                    class="group-toggle"
                    onclick={() => toggleSemester(semester.id)}
                    aria-expanded={isSemesterOpen(semester.id)}
                >
                    <span>{semester.name}</span>
                    <span class="chevron" class:open={isSemesterOpen(semester.id)}><ThemeIcon name="chevron-right" size={14} /></span>
                </button>

                {#if isSemesterOpen(semester.id)}
                    <ul class="subject-list">
                        {#each semester.subjects as subject}
                            {@const subjectPath = `/${semester.id}/${subject.id}`}
                            <li>
                                <a
                                    href="{base}{subjectPath}"
                                    class="nav-item"
                                    class:active={isActive(subjectPath)}
                                    title={subject.name}
                                >
                                    <span class="icon">
                                        <ThemeIcon name={subject.icon} size={18} />
                                    </span>
                                    <span class="label">{subject.name}</span>
                                    {#if subject.status}
                                        <span class="status {subject.status}">{STATUS_LABELS[subject.status] ||
                                                "Belum"}</span>
                                    {/if}
                                </a>
                            </li>
                        {/each}
                    </ul>
                {/if}
            </div>
        {/each}

        <a
            href="{base}/catalog"
            class="nav-item"
            class:active={isActive("/catalog")}
        >
            <span class="icon"><ThemeIcon name="search" size={18} /></span>
            <span class="label">Katalog</span>
        </a>
    </nav>

    <button
        type="button"
        class="theme-toggle"
        role="switch"
        onclick={onToggleTheme}
        aria-checked={theme === "dark"}
    >
        <span>Mode gelap</span>
        <span class="track" class:on={theme === "dark"}><span class="knob"></span></span>
    </button>
</div>

<style>
    .sidebar-content {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 12px 12px 20px;
    }

    .sidebar-top {
        display: flex;
        align-items: center;
        gap: 4px;
    }

    .sidebar-top .nav-item {
        flex: 1;
    }

    .sheet-close {
        display: none;
        flex: none;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: var(--radius);
        background: none;
        color: var(--color-ink);
        align-items: center;
        justify-content: center;
    }

    /* ===== The open topic ===== */
    .topic-context {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 0 10px;
    }

    .crumbs {
        margin: 0;
        font-size: 0.8125rem;
        line-height: 1.5;
        color: var(--color-ink-soft);
    }

    .crumbs a {
        color: var(--color-ink);
        text-underline-offset: 3px;
    }

    .tags {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
    }

    .previous {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 32px;
        font: 700 0.8125rem/1.3 var(--font-display);
        color: var(--color-ink-muted);
        text-decoration: none;
    }

    .previous:hover {
        color: var(--color-ink);
        text-decoration: underline;
    }

    /* ===== Navigation ===== */
    .nav {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .nav-item {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 40px;
        padding: 0 10px;
        border-radius: 8px;
        color: var(--color-ink);
        font: 600 0.875rem/1.3 var(--font-display);
        text-decoration: none;
    }

    .nav-item:hover {
        background: var(--color-surface-soft);
    }

    .nav-item.active {
        background: var(--color-surface-muted);
        font-weight: 800;
    }

    .icon {
        display: inline-flex;
        flex: none;
        color: var(--color-ink-muted);
    }

    .label {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .group-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        min-height: 36px;
        padding: 0 10px;
        border: 0;
        border-radius: 8px;
        background: none;
        color: var(--color-ink-soft);
        font-size: 0.8125rem;
        text-align: left;
    }

    .group-toggle:hover {
        color: var(--color-ink);
    }

    .chevron {
        display: inline-flex;
        transition: transform 0.15s ease;
    }

    .chevron.open {
        transform: rotate(90deg);
    }

    .subject-list,
    .outline-list {
        list-style: none;
        margin: 0;
        padding: 0;
    }

    .subject-list li,
    .outline-list li {
        margin: 0;
        padding: 0;
    }

    .outline-list {
        max-height: 300px;
        overflow-y: auto;
    }

    .outline-item {
        display: block;
        padding: 6px 10px;
        border-radius: 8px;
        color: var(--color-ink-muted);
        font-size: 0.84rem;
        line-height: 1.4;
        text-decoration: none;
    }

    .outline-item:hover {
        background: var(--color-surface-soft);
    }

    .outline-item.active {
        background: var(--color-surface-muted);
        color: var(--color-ink);
        font-weight: 600;
    }

    .outline-item.subheading {
        padding-left: 24px;
    }

    .status {
        flex: none;
        font: 600 0.75rem var(--font-body);
        color: var(--color-ink-soft);
    }

    .status.done {
        color: var(--color-status-success-text);
    }

    .status.wip {
        color: var(--color-callout-warning-text);
    }

    /* ===== Theme ===== */
    .theme-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 44px;
        padding: 0 10px;
        border: 0;
        border-radius: 8px;
        background: none;
        color: var(--color-ink);
        font-size: 0.875rem;
    }

    .theme-toggle:hover {
        background: var(--color-surface-soft);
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

    @media (max-width: 768px) {
        .sheet-close {
            display: inline-flex;
        }

        .nav-item,
        .group-toggle,
        .previous {
            min-height: 44px;
        }

        .outline-item {
            padding-top: 11px;
            padding-bottom: 11px;
        }

        .outline-list {
            max-height: none;
        }
    }
</style>
