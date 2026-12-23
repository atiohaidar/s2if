<script lang="ts">
  import { base } from '$app/paths';
  import { curriculum } from '$lib/data/content';
  import SubjectCard from '$lib/components/SubjectCard.svelte';
  import ThemeIcon from '$lib/components/ThemeIcon.svelte';
</script>

<svelte:head>
  <title>S2IF Notebook - Beranda</title>
  <meta
    name="description"
    content="Buku catatan digital untuk materi kuliah S2 Informatika. Berisi catatan, visualisasi interaktif, dan latihan praktek dengan metode Active Learning."
  />
</svelte:head>

<div class="home-page">
  <header class="hero">
    <h1>S2IF</h1>
    <a class="search" href="{base}/catalog"><ThemeIcon name="search" size={16} /> Cari materi</a>
  </header>

  <div id="curriculum">
    {#each curriculum as semester}
      <section class="semester">
        <h2>{semester.name}</h2>
        <div class="subjects">
          {#each semester.subjects as subject}
            <SubjectCard {subject} semesterId={semester.id} />
          {/each}
        </div>
      </section>
    {/each}
  </div>

  <details id="learning-method" class="method">
    <summary>Cara belajar</summary>
    <ol>
      <li>Pahami satu topik.</li>
      <li>Tekan <strong>Catatan</strong>, lalu tulis ulang dengan bahasamu sendiri. (Metode Feynman)</li>
      <li>Kerjakan kuis dan mainkan visualisasinya, kalau ada. (Testing Effect, Dual Coding)</li>
    </ol>
  </details>

  <footer>
    <a href="https://github.com/atiohaidar/s2if" target="_blank" rel="noopener noreferrer">GitHub</a>
    <a href="https://atiohaidar.github.io" target="_blank" rel="noopener noreferrer">Portfolio</a>
  </footer>
</div>

<style>
  .home-page {
    max-width: 760px;
    margin: 0 auto;
  }

  .hero {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .hero h1 {
    margin: 0;
  }

  .search {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 48px;
    padding: 0 20px;
    border-radius: var(--radius);
    background: var(--color-binder);
    color: var(--color-text-on-accent) !important;
    font: 700 1rem var(--font-display);
    white-space: nowrap;
    text-decoration: none !important;
  }

  .search:hover {
    background: var(--color-binder-hover);
  }

  .semester h2 {
    margin: 2rem 0 0.75rem;
  }

  .subjects {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 8px;
  }

  .method {
    margin-top: 2.5rem;
    border-top: 1px solid var(--color-line);
  }

  .method summary {
    padding: 14px 0;
    font: 700 1rem var(--font-display);
    cursor: pointer;
  }

  .method ol {
    margin-bottom: 1rem;
  }

  footer {
    display: flex;
    gap: 24px;
    padding-top: 0.5rem;
    border-top: 1px solid var(--color-line);
  }

  footer a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--color-ink-soft);
    font-size: 0.875rem;
  }

  @media (max-width: 768px) {
    .subjects {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
