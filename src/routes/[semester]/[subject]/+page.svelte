<script lang="ts">
    import { dev } from "$app/environment";
    import { page } from "$app/state";
    import { base } from "$app/paths";
    import { curriculum, findSubject } from "$lib/data/content";
    import { STATUS_LABELS } from "$lib/data/constants";
    import TopicCard from "$lib/components/TopicCard.svelte";
    import Sticker from "$lib/components/Sticker.svelte";

    const semesterId = $derived(page.params.semester ?? "");
    const subjectId = $derived(page.params.subject ?? "");
    const subject = $derived(findSubject(semesterId, subjectId));
    const semester = $derived(curriculum.find((entry) => entry.id === semesterId));
    const materiTopics = $derived(
        (subject?.topics ?? []).filter(
            (topic) => (topic.track ?? "materi") === "materi",
        ),
    );
    const bedahSoalTopics = $derived(
        (subject?.topics ?? []).filter((topic) => topic.track === "bedah-soal"),
    );
</script>

<svelte:head>
    <title>{subject?.name ?? "Subject"} - S2IF Notebook</title>
    <meta
        name="description"
        content="Materi {subject?.name ??
            'Subject'} untuk S2 Informatika. Catatan, visualisasi, dan latihan praktek."
    />
</svelte:head>

{#if subject}
    <div class="subject-page">
        <header class="subject-header">
            <p>
                {semester?.name ?? semesterId}
                {#if subject.status}
                    <Sticker type={subject.status} small>{STATUS_LABELS[subject.status] || "Belum"}</Sticker>
                {/if}
            </p>
            <h1>{subject.name}</h1>
        </header>

        <section class="topics-section">
            {#if materiTopics.length > 0}
                <div class="topics-list">
                    {#each materiTopics as topic}
                        <TopicCard {topic} {semesterId} {subjectId} />
                    {/each}
                </div>
            {:else}
                <div class="empty-state">
                    <p>Belum ada materi</p>
                    {#if dev}
                        <p class="hint">
                            Tambahkan <code>topic.manifest.ts</code> di folder topic,
                            misalnya <code>src/routes/{semesterId}/{subjectId}/[nama-topic]/topic.manifest.ts</code>
                        </p>
                    {/if}
                </div>
            {/if}
        </section>

        {#if bedahSoalTopics.length > 0}
            <section class="topics-section">
                <h2>Bedah Soal</h2>
                <div class="topics-list">
                    {#each bedahSoalTopics as topic}
                        <TopicCard {topic} {semesterId} {subjectId} />
                    {/each}
                </div>
            </section>
        {/if}

        {#if dev}
            <section class="add-note-section">
                <h2>Cara Menambah Catatan Baru</h2>
                <ol>
                    <li>
                        Buat folder baru di <code>src/routes/{semesterId}/{subjectId}/[nama-topic]</code>
                    </li>
                    <li>
                        Buat file <code>+page.svelte</code> di dalam folder tersebut
                    </li>
                    <li>
                        Buat file <code>topic.manifest.ts</code> dengan metadata
                        lengkap (id/slug/title/type/status/order/tags/prereq/renderMode),
                        <code>track: "bedah-soal"</code> untuk bedah soal
                    </li>
                </ol>
            </section>
        {/if}
    </div>
{:else}
    <div class="not-found">
        <h1>Mata kuliah tidak ditemukan</h1>
        <a href="{base}/">Ke Beranda</a>
    </div>
{/if}

<style>
    .subject-header p {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 0.25rem;
        font-size: 0.875rem;
        color: var(--color-ink-soft);
    }

    .topics-section h2 {
        margin: 2rem 0 0.75rem;
    }

    .topics-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .empty-state {
        padding: 1.25rem;
        border: 1px dashed var(--color-note-lines);
        border-radius: var(--radius);
        color: var(--color-ink-muted);
    }

    .empty-state p {
        margin: 0;
    }

    .hint {
        font-size: 0.875rem;
    }

    .add-note-section {
        margin-top: 2.5rem;
        padding-top: 0.5rem;
        border-top: 1px solid var(--color-line);
    }

    .not-found {
        max-width: 760px;
        margin: 0 auto;
    }
</style>
