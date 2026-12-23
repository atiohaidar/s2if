<script lang="ts">
    interface Props {
        title: string;
        children?: import("svelte").Snippet;
    }

    let { title, children }: Props = $props();
</script>

<section class="note-section">
    <h2 class="section-title">{title}</h2>
    <div class="section-content">
        {#if children}
            {@render children()}
        {/if}
    </div>
</section>

<style>
    .note-section {
        margin-bottom: 2.25rem;
    }

    .section-title {
        margin: 0 0 0.5rem;
    }

    .section-content {
        line-height: 1.7;
    }

    /* The text one reads, larger than the widgets around it */
    .section-content > :global(:is(p, ul, ol)) {
        font-size: 1.25rem;
        line-height: 1.75;
    }

    .section-content > :global(:is(ul, ol) li) {
        line-height: inherit;
    }

    @media (max-width: 768px) {
        .section-content > :global(:is(p, ul, ol)) {
            font-size: 1.1875rem;
        }
    }
</style>
