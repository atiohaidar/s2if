<script lang="ts">
    import { topicHeader } from "$lib/topic-header.svelte";

    interface Props {
        title: string;
        date?: string;
        status?: "done" | "wip" | "todo";
        tags?: string[];
    }

    let { title, status, tags = [] }: Props = $props();

    // The menu shows the status and labels, so the page itself starts with its title
    $effect(() => {
        topicHeader.status = status ?? null;
        topicHeader.tags = tags;

        return () => {
            topicHeader.status = null;
            topicHeader.tags = [];
        };
    });
</script>

<header class="note-header">
    <h1>{title}</h1>
</header>
