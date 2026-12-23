<script lang="ts">
    import { page } from "$app/state";
    import { base } from "$app/paths";
    import { findSubject } from "$lib/data/content";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    interface Props {
        href: string;
        label?: string;
    }

    let { href, label = "Kembali" }: Props = $props();

    // Prepend base path if href starts with /
    const fullHref = $derived(href.startsWith("/") ? `${base}${href}` : href);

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
    const previousTopic = $derived(topicIndex > 0 ? topicList[topicIndex - 1] : null);
</script>

<!-- The next topic sits in the bar at the bottom of the screen (TopicBar) -->
<footer class="note-navigation">
    {#if previousTopic}
        <a
            href="{base}/{semesterId}/{subjectId}/{previousTopic.id}"
            aria-label="Topik sebelumnya: {previousTopic.name}"
        >
            <ThemeIcon name="chevron-left" size={16} />
            <span>{previousTopic.name}</span>
        </a>
    {/if}
    <a href={fullHref} aria-label={label}>{label.replace(/^Kembali ke /, "")}</a>
</footer>

<style>
    .note-navigation {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 24px;
        margin-top: 3rem;
        padding-top: 0.75rem;
        border-top: 1px solid var(--color-line);
    }

    .note-navigation a {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 44px;
        font: 700 0.9375rem/1.3 var(--font-display);
        color: var(--color-ink-muted);
        text-decoration: none;
    }

    .note-navigation a:hover {
        color: var(--color-ink);
        text-decoration: underline;
    }
</style>
