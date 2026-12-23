<script lang="ts">
    import type { Topic } from "$lib/data/content";
    import { STATUS_LABELS, TOPIC_TYPE_ICONS, TOPIC_TYPE_LABELS } from "$lib/data/constants";
    import { base } from "$app/paths";
    import Sticker from "$lib/components/Sticker.svelte";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    interface Props {
        topic: Topic;
        semesterId: string;
        subjectId: string;
    }

    let { topic, semesterId, subjectId }: Props = $props();

    const typeLabel = $derived(TOPIC_TYPE_LABELS[topic.type] ?? "Soal");
</script>

<a href="{base}/{semesterId}/{subjectId}/{topic.id}" class="topic-card">
    <div class="topic-icon" title={typeLabel}>
        <ThemeIcon name={TOPIC_TYPE_ICONS[topic.type] ?? "topic-soal"} size={18} />
        <span class="sr-only">{typeLabel}</span>
    </div>
    <div class="topic-info">
        <h4 class="topic-name">{topic.name}</h4>
        {#if topic.summary}
            <p class="topic-summary">{topic.summary}</p>
        {/if}
    </div>
    {#if topic.status}
        <Sticker type={topic.status} small>{STATUS_LABELS[topic.status]}</Sticker>
    {/if}
</a>

<style>
    .topic-card {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 14px 16px;
        background: var(--color-surface);
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        color: var(--color-ink);
        text-decoration: none !important;
    }

    .topic-card:hover {
        border-color: var(--color-note-lines);
    }

    .topic-icon {
        flex: none;
        color: var(--color-ink-muted);
    }

    .topic-info {
        flex: 1;
        min-width: 0;
    }

    .topic-name {
        margin: 0;
        font-size: 1rem;
        font-weight: 700;
    }

    .topic-summary {
        margin: 2px 0 0;
        font-size: 0.875rem;
        line-height: 1.5;
        color: var(--color-ink-soft);
    }
</style>
