<script lang="ts">
    import { Check, Hourglass, Circle } from "lucide-svelte";

    interface Props {
        type?: "done" | "wip" | "todo" | "important";
        small?: boolean;
        children?: import("svelte").Snippet;
    }

    let { type = "todo", small = false, children }: Props = $props();
</script>

<span class="sticker sticker-{type}" class:small>
    {#if type !== "important"}
        <span class="sticker-icon">
            {#if type === "done"}
                <Check size={small ? 12 : 14} strokeWidth={3} />
            {:else if type === "wip"}
                <Hourglass size={small ? 12 : 14} strokeWidth={2.5} />
            {:else}
                <Circle size={small ? 12 : 14} strokeWidth={2.5} />
            {/if}
        </span>
    {/if}
    {#if children}
        {@render children()}
    {/if}
</span>

<style>
    .sticker {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 9px;
        border-radius: var(--radius-sm);
        font: 800 0.8125rem/1.5 var(--font-display);
    }

    .sticker.small {
        padding: 1px 7px;
        font-size: 0.75rem;
        gap: 4px;
    }

    .sticker-icon {
        display: inline-flex;
    }

    .sticker-done {
        background: var(--color-status-success-soft);
        color: var(--color-status-success-text);
    }

    .sticker-wip {
        background: var(--color-callout-warning-start);
        color: var(--color-callout-warning-text);
    }

    .sticker-todo,
    .sticker-important {
        background: var(--color-surface-muted);
        color: var(--color-ink-muted);
    }
</style>
