<script lang="ts">
    import { page } from "$app/state";
    import { base } from "$app/paths";
    import { findSubject } from "$lib/data/content";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    const pathSegments = $derived.by(() => {
        const withoutBase =
            base && page.url.pathname.startsWith(base)
                ? page.url.pathname.slice(base.length)
                : page.url.pathname;

        return withoutBase.split("/").filter(Boolean);
    });
    const semesterId = $derived(pathSegments[0] ?? "");
    const subjectId = $derived(pathSegments[1] ?? "");
    const topicId = $derived(pathSegments[2] ?? "");
    const topicList = $derived(
        (findSubject(semesterId, subjectId)?.topics ?? [])
            .slice()
            .sort((left, right) => left.order - right.order),
    );
    const topicIndex = $derived(topicList.findIndex((topic) => topic.id === topicId));
    const nextTopic = $derived(topicIndex >= 0 ? (topicList[topicIndex + 1] ?? null) : null);
</script>

{#if nextTopic}
    <nav class="topic-bar" aria-label="Topik berikutnya">
        <a class="next" href="{base}/{semesterId}/{subjectId}/{nextTopic.id}">
            <span>{nextTopic.name}</span>
            <ThemeIcon name="chevron-right" size={16} />
        </a>
    </nav>
{/if}

<style>
    .topic-bar {
        position: sticky;
        bottom: 0;
        z-index: 40;
        display: flex;
        justify-content: flex-end;
        padding: 14px 24px;
        background: var(--color-surface);
        border-top: 1px solid var(--color-line);
    }

    .next {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-width: 0;
        max-width: 100%;
        height: 48px;
        padding: 0 20px;
        border-radius: var(--radius);
        background: var(--color-binder);
        color: var(--color-text-on-accent);
        font: 700 1rem var(--font-display);
        text-decoration: none;
    }

    .next:hover {
        background: var(--color-binder-hover);
    }

    .next span {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    @media (max-width: 768px) {
        .topic-bar {
            padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
        }

        .next {
            width: 100%;
        }
    }
</style>
