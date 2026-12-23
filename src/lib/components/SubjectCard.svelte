<script lang="ts">
    import Sticker from "./Sticker.svelte";
    import type { Subject } from "$lib/data/content";
    import { STATUS_LABELS } from "$lib/data/constants";
    import { base } from "$app/paths";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    interface Props {
        subject: Subject;
        semesterId: string;
    }

    let { subject, semesterId }: Props = $props();
</script>

<a href="{base}/{semesterId}/{subject.id}" class="subject-card">
    <span class="icon"><ThemeIcon name={subject.icon} size={20} /></span>
    <span class="name">{subject.name}</span>
    {#if subject.status}
        <Sticker type={subject.status} small>{STATUS_LABELS[subject.status]}</Sticker>
    {/if}
</a>

<style>
    .subject-card {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 60px;
        padding: 8px 16px;
        box-sizing: border-box;
        background: var(--color-surface);
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        color: var(--color-ink);
        text-decoration: none !important;
    }

    .subject-card:hover {
        border-color: var(--color-note-lines);
    }

    .icon {
        flex: none;
        color: var(--color-ink-muted);
    }

    .name {
        flex: 1;
        min-width: 0;
        font: 700 1rem/1.35 var(--font-display);
    }
</style>
