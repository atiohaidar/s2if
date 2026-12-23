<script lang="ts">
    import GraphVisualizer from './GraphVisualizer.svelte';
    import GraphLegend from './GraphLegend.svelte';

    const nodes = [
        { id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' },
        { id: 'E' }, { id: 'F' }, { id: 'G' }
    ];

    const edges = [
        { source: 'A', target: 'B' }, { source: 'A', target: 'C' },
        { source: 'B', target: 'D' }, { source: 'B', target: 'E' },
        { source: 'C', target: 'F' }, { source: 'C', target: 'G' },
        { source: 'D', target: 'A' }
    ];

    let queue = $state(['A']);
    let visited = $state(new Set(['A']));
    let processed = $state(new Set<string>());
    let activeNode = $state<string | null>(null);
    let stepDescription = $state("Mulai dari A.");
    let isRunning = $state(false);

    function reset() {
        queue = ['A'];
        visited = new Set(['A']);
        processed = new Set();
        activeNode = null;
        stepDescription = "Mulai dari A.";
        isRunning = false;
    }

    function nextStep() {
        if (queue.length === 0) {
            activeNode = null;
            stepDescription = "Selesai! Semua node yang dapat dijangkau telah diproses.";
            return;
        }

        isRunning = true;
        const u = queue.shift()!;
        activeNode = u;
        processed.add(u);
        
        const neighbors = edges
            .filter(e => e.source === u)
            .map(e => e.target);

        let addedNodes: string[] = [];
        neighbors.forEach(v => {
            if (!visited.has(v)) {
                visited.add(v);
                queue.push(v);
                addedNodes.push(v);
            }
        });

        if (addedNodes.length > 0) {
            stepDescription = `Mengunjungi node ${u}. Menemukan tetangga baru: ${addedNodes.join(', ')}. Masukkan ke antrian.`;
        } else {
            stepDescription = `Mengunjungi node ${u}. Tidak ada tetangga baru yang belum dikunjungi.`;
        }
    }
</script>

<div class="simulator-container">
    <div class="controls">
        <button class="btn primary" onclick={nextStep} disabled={queue.length === 0 && activeNode !== null}>
            {isRunning ? 'Next' : 'Mulai'}
        </button>
        <button class="btn secondary" onclick={reset}>Reset</button>
    </div>

    <div class="status-panel">
        <div class="status-item">
            <strong>Antrian (Queue):</strong>
            <div class="list">
                {#each queue as item}
                    <span class="badge queue">{item}</span>
                {/each}
            </div>
        </div>
        <div class="status-item">
            <strong>Sudah Dikunjungi:</strong>
            <div class="list">
                {#each Array.from(visited) as item}
                    <span class="badge visited">{item}</span>
                {/each}
            </div>
        </div>
    </div>

    <p class="description">{stepDescription}</p>

    <GraphVisualizer 
        {nodes} 
        {edges} 
        directed={true} 
        highlightedNodes={visited}
        {activeNode}
    />

    <GraphLegend items={[
        { color: 'var(--color-surface-elevated)', label: 'Belum Dikunjungi' },
        { color: 'var(--color-status-wip)', label: 'Dalam Antrian (Queue)' },
        { color: 'var(--color-link)', label: 'Sudah Dikunjungi' },
        { color: 'var(--color-accent)', label: 'Node Aktif' }
    ]} />
</div>

<style>
    .simulator-container {
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        padding: 1.5rem;
        background: var(--color-surface-elevated);
    }

    .controls {
        display: flex;
        gap: 1rem;
        margin-bottom: 1.5rem;
    }

    .btn {
        padding: 0.6rem 1.2rem;
        border-radius: var(--radius);
        font-weight: 700;
        cursor: pointer;
        border: none;
        transition: transform 0.1s, opacity 0.2s;
    }

    .primary { background: var(--color-surface-muted); color: var(--color-ink); }
    .secondary { border: 1px solid var(--color-line); background: var(--color-surface-elevated); color: var(--color-ink); }

    .status-panel {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
        margin-bottom: 1rem;
    }

    .status-item {
        background: var(--color-surface-soft);
        padding: 0.8rem;
        border-radius: var(--radius);
    }

    .list {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        margin-top: 0.4rem;
    }

    .badge {
        padding: 0.2rem 0.6rem;
        border-radius: var(--radius-sm);
        font-size: 0.9rem;
        font-weight: bold;
    }

    .queue { background: var(--color-status-wip); color: var(--color-text-on-wip); }
    .visited { background: var(--color-link); color: var(--color-text-on-accent); }

    .description {
        margin: 1rem 0;
        font-style: italic;
        color: var(--color-ink-muted);
        min-height: 2.5em;
    }
</style>
