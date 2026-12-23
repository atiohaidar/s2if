<script lang="ts">
    import { base } from "$app/paths";
    import { catalog, curriculum } from "$lib/data/content";
    import { STATUS_LABELS, TOPIC_TYPE_LABELS } from "$lib/data/constants";

    let searchQuery = $state("");
    let showAdvancedFilters = $state(false);
    let semesterFilter = $state("all");
    let kindFilter = $state("all");
    let statusFilter = $state("all");
    let trackFilter = $state("all");
    let typeFilter = $state("all");

    const normalizedQuery = $derived(searchQuery.trim().toLowerCase());
    const semesters = $derived(catalog.filter((entry) => entry.kind === "semester"));
    const kindOptions = ["all", "subject", "topic"] as const;
    const statusOptions = ["all", "done", "wip", "todo"] as const;
    const trackOptions = ["all", "materi", "bedah-soal"] as const;
    const typeOptions = ["all", "catatan", "visual", "praktek"] as const;
    const kindLabels: Record<string, string> = { subject: "Mata kuliah", topic: "Topik" };
    const trackLabels: Record<string, string> = { materi: "Materi", "bedah-soal": "Bedah soal" };
    const hasAdvancedFilterActive = $derived(
        semesterFilter !== "all" ||
            kindFilter !== "all" ||
            statusFilter !== "all" ||
            trackFilter !== "all" ||
            typeFilter !== "all",
    );

    function resetAdvancedFilters() {
        semesterFilter = "all";
        kindFilter = "all";
        statusFilter = "all";
        trackFilter = "all";
        typeFilter = "all";
    }

    const searchResults = $derived(
        catalog.filter((entry) => {
            if (entry.kind === "semester") {
                return false;
            }

            if (semesterFilter !== "all" && entry.semesterId !== semesterFilter) {
                return false;
            }

            if (kindFilter !== "all" && entry.kind !== kindFilter) {
                return false;
            }

            if (statusFilter !== "all" && entry.status !== statusFilter) {
                return false;
            }

            if (trackFilter !== "all" && entry.track !== trackFilter) {
                return false;
            }

            if (typeFilter !== "all" && entry.type !== typeFilter) {
                return false;
            }

            if (normalizedQuery.length === 0) {
                return true;
            }

            const haystack = [
                entry.semesterName,
                entry.subjectName,
                entry.topicName ?? "",
                entry.track ?? "",
                entry.type ?? "",
                entry.status ?? "",
                entry.kind,
            ]
                .join(" ")
                .toLowerCase();

            return haystack.includes(normalizedQuery);
        }),
    );

    const semesterGroups = $derived(
        curriculum.map((semester) => ({
            semester,
            subjects: searchResults.filter(
                (entry) =>
                    entry.semesterId === semester.id &&
                    entry.kind === "subject",
            ),
            topics: searchResults.filter(
                (entry) => entry.semesterId === semester.id && entry.kind === "topic",
            ),
        })),
    );
</script>

<svelte:head>
    <title>Katalog Konten - S2IF Notebook</title>
    <meta
        name="description"
        content="Indeks global materi S2IF Notebook untuk mencari semester, mata kuliah, dan topik dengan cepat."
    />
</svelte:head>

<div class="catalog-page">
    <h1>Katalog</h1>

    <section>
        <div class="search-row">
            <label for="catalog-search" class="sr-only">Cari materi</label>
            <input
                id="catalog-search"
                type="search"
                bind:value={searchQuery}
                placeholder="Cari materi"
            />
            <button
                class="advanced-toggle"
                class:active={hasAdvancedFilterActive}
                onclick={() => (showAdvancedFilters = !showAdvancedFilters)}
                aria-expanded={showAdvancedFilters}
                aria-controls="advanced-filters"
            >
                Filter
            </button>
        </div>

        {#if showAdvancedFilters}
            <div id="advanced-filters" class="filter-grid">
                <label>
                    <span>Semester</span>
                    <select bind:value={semesterFilter}>
                        <option value="all">Semua</option>
                        {#each semesters as semester}
                            <option value={semester.semesterId}>{semester.semesterName}</option>
                        {/each}
                    </select>
                </label>

                <label>
                    <span>Jenis</span>
                    <select bind:value={kindFilter}>
                        {#each kindOptions as option}
                            <option value={option}>{kindLabels[option] ?? "Semua"}</option>
                        {/each}
                    </select>
                </label>

                <label>
                    <span>Status</span>
                    <select bind:value={statusFilter}>
                        {#each statusOptions as option}
                            <option value={option}>{STATUS_LABELS[option] ?? "Semua"}</option>
                        {/each}
                    </select>
                </label>

                <label>
                    <span>Track</span>
                    <select bind:value={trackFilter}>
                        {#each trackOptions as option}
                            <option value={option}>{trackLabels[option] ?? "Semua"}</option>
                        {/each}
                    </select>
                </label>

                <label>
                    <span>Tipe</span>
                    <select bind:value={typeFilter}>
                        {#each typeOptions as option}
                            <option value={option}>{TOPIC_TYPE_LABELS[option] ?? "Semua"}</option>
                        {/each}
                    </select>
                </label>
            </div>
        {/if}

        <div class="stats">
            <span role="status">{searchResults.length} hasil</span>
            {#if hasAdvancedFilterActive}
                <button class="reset-filters" onclick={resetAdvancedFilters}>Reset filter</button>
            {/if}
        </div>
    </section>

    {#each semesterGroups as group}
        {#if group.subjects.length > 0 || group.topics.length > 0}
            <section class="semester-section">
                <h2>{group.semester.name}</h2>

                {#each group.subjects as subject}
                    <a class="entry-card" href={`${base}/${group.semester.id}/${subject.subjectId}`}>
                        <strong>{subject.subjectName}</strong>
                        <span>{kindLabels.subject}</span>
                    </a>
                {/each}
                {#each group.topics as topic}
                    <a
                        class="entry-card"
                        href={`${base}/${group.semester.id}/${topic.subjectId}/${topic.topicId}`}
                    >
                        <strong>{topic.topicName}</strong>
                        <span>{topic.subjectName}</span>
                    </a>
                {/each}
            </section>
        {/if}
    {/each}
</div>

<style>
    .catalog-page {
        max-width: 760px;
        margin: 0 auto;
    }

    .search-row {
        display: flex;
        gap: 8px;
    }

    .search-row input {
        box-sizing: border-box;
        flex: 1;
        min-width: 0;
        height: 48px;
        padding: 0 14px;
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        background: var(--color-surface-elevated);
        font-size: 1rem;
    }

    .search-row input:focus {
        outline: 2px solid var(--color-ink);
        outline-offset: -1px;
    }

    .advanced-toggle {
        height: 48px;
        padding: 0 18px;
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        background: var(--color-surface);
        color: var(--color-ink);
        font-size: 0.9375rem;
    }

    .advanced-toggle:hover {
        border-color: var(--color-note-lines);
    }

    .advanced-toggle.active {
        background: var(--color-binder);
        border-color: var(--color-binder);
        color: var(--color-text-on-accent);
    }

    .filter-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 8px;
        margin-top: 12px;
    }

    .filter-grid label {
        display: grid;
        gap: 4px;
        font: 700 0.8125rem var(--font-display);
    }

    .filter-grid select {
        width: 100%;
        height: 40px;
        padding: 0 8px;
        border: 1px solid var(--color-line);
        border-radius: 8px;
        background: var(--color-surface-elevated);
        font-size: 0.875rem;
    }

    .stats {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 44px;
        font-size: 0.875rem;
        color: var(--color-ink-soft);
    }

    .reset-filters {
        padding: 0;
        border: 0;
        background: none;
        color: var(--color-ink);
        font-size: 0.875rem;
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    .semester-section h2 {
        margin: 1rem 0 0.25rem;
    }

    .entry-card {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 0;
        border-bottom: 1px solid var(--color-line);
        text-decoration: none !important;
    }

    .entry-card strong {
        font: 700 1rem/1.4 var(--font-display);
    }

    .entry-card:hover strong {
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    .entry-card span {
        flex: none;
        max-width: 45%;
        font-size: 0.8125rem;
        color: var(--color-ink-soft);
        text-align: right;
    }

    @media (max-width: 768px) {
        .filter-grid {
            grid-template-columns: 1fr 1fr;
        }

        .entry-card {
            flex-direction: column;
            gap: 2px;
        }

        .entry-card span {
            max-width: none;
            text-align: left;
        }
    }
</style>
