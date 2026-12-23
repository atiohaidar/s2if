<script lang="ts">
    import { onMount } from "svelte";
    import { CALLOUT_TITLES } from "$lib/data/constants";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    interface Props {
        type?: "tip" | "warning" | "info" | "danger";
        title?: string;
        scrollX?: boolean;
        children?: import("svelte").Snippet;
    }

    let { type = "tip", title, scrollX = false, children }: Props = $props();

    // On a phone the body opens with a tap; on wider screens it is always there
    let isPhone = $state(false);
    let open = $state(false);
    const heading = $derived(title ?? CALLOUT_TITLES[type]);

    onMount(() => {
        const phone = window.matchMedia("(max-width: 768px)");
        const update = () => (isPhone = phone.matches);
        update();
        phone.addEventListener("change", update);
        return () => phone.removeEventListener("change", update);
    });
</script>

<blockquote class="callout callout-{type}" class:scroll-x={scrollX}>
    {#if isPhone && children}
        <button
            type="button"
            class="callout-title callout-toggle"
            onclick={() => (open = !open)}
            aria-expanded={open}
        >
            <span>{heading}</span>
            <span class="chevron" class:open><ThemeIcon name="chevron-down" size={16} /></span>
        </button>
    {:else}
        <strong class="callout-title">{heading}</strong>
    {/if}
    {#if children}
        <div class="callout-body" class:open>
            {@render children()}
        </div>
    {/if}
</blockquote>

<style>
    .callout {
        margin: 1.5rem 0;
        padding: 1.125rem 1.375rem;
        border-radius: 14px;
        font-size: 1.0625rem;
        font-style: normal;
        line-height: 1.65;
    }

    .callout-title {
        display: block;
        font: 800 1.0625rem/1.6 var(--font-display);
    }

    .callout-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        width: 100%;
        min-height: 54px;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        text-align: left;
    }

    .chevron {
        flex: none;
        transition: transform 0.15s ease;
    }

    .chevron.open {
        transform: rotate(180deg);
    }

    .callout.scroll-x .callout-body {
        overflow-x: auto;
        overflow-y: hidden;
    }

    .callout-body > :global(p) {
        margin: 0.25rem 0;
    }

    .callout-tip {
        background: var(--color-callout-tip-start);
        color: var(--color-callout-tip-text);
    }

    .callout-warning {
        background: var(--color-callout-warning-start);
        color: var(--color-callout-warning-text);
    }

    .callout-info {
        background: var(--color-callout-info-start);
        color: var(--color-callout-info-text);
    }

    .callout-danger {
        background: var(--color-callout-danger-start);
        color: var(--color-callout-danger-text);
    }

    @media (max-width: 768px) {
        .callout {
            padding: 0 16px;
            font-size: 1rem;
        }

        .callout-title {
            padding: 14px 0;
        }

        .callout-toggle {
            padding: 0;
        }

        .callout-body {
            display: none;
            padding-bottom: 14px;
        }

        .callout-body.open {
            display: block;
        }
    }
</style>
