<script lang="ts">
    import GraphVisualizer from './GraphVisualizer.svelte';
    import GraphLegend from './GraphLegend.svelte';

    const nodes = [
        { id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }, { id: 'E' }
    ];

    const edges = [
        { source: 'A', target: 'B', weight: 4 },
        { source: 'A', target: 'C', weight: 2 },
        { source: 'B', target: 'C', weight: 1 },
        { source: 'B', target: 'D', weight: 5 },
        { source: 'C', target: 'D', weight: 8 },
        { source: 'C', target: 'E', weight: 10 },
        { source: 'D', target: 'E', weight: 2 }
    ];

    let distances = $state<Record<string, number>>({ A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity });
    let parents = $state<Record<string, string>>({});
    let queue = $state<{id: string, dist: number}[]>([{ id: 'A', dist: 0 }]);
    let processed = $state(new Set<string>());
    let activeNode = $state<string | null>(null);
    let stepDescription = $state("Jalur terpendek dari A.");

    function reset() {
        distances = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity };
        parents = {};
        queue = [{ id: 'A', dist: 0 }];
        processed = new Set();
        activeNode = null;
        stepDescription = "Jalur terpendek dari A.";
    }

    function nextStep() {
        if (queue.length === 0) {
            activeNode = null;
            stepDescription = "Selesai! Semua jalur terpendek dari A telah ditemukan.";
            return;
        }

        // Sort queue by distance (Priority Queue behavior)
        queue.sort((a, b) => a.dist - b.dist);
        const u = queue.shift()!;
        
        if (processed.has(u.id)) {
            nextStep();
            return;
        }

        activeNode = u.id;
        processed.add(u.id);

        const neighbors = edges.filter(e => e.source === u.id);
        let updates: string[] = [];

        neighbors.forEach(edge => {
            const v = edge.target;
            const newDist = distances[u.id] + edge.weight;
            if (newDist < distances[v]) {
                distances[v] = newDist;
                parents[v] = u.id;
                queue.push({ id: v, dist: newDist });
                updates.push(v);
            }
        });

        if (updates.length > 0) {
            stepDescription = `Memproses Node ${u.id}. Berhasil relaksasi ke: ${updates.join(', ')}.`;
        } else {
            stepDescription = `Memproses Node ${u.id}. Tidak ada jalur yang lebih pendek ditemukan dari sini.`;
        }
    }
</script>

<div class="simulator-container">
    <div class="controls">
        <button class="btn primary" onclick={nextStep} disabled={queue.length === 0 && activeNode !== null}>
            Next
        </button>
        <button class="btn secondary" onclick={reset}>Reset</button>
    </div>

    <div class="stats-grid">
        <div class="stat-item">
            <strong>Priority Queue:</strong>
            <div class="list">
                {#each [...queue].sort((a,b)=>a.dist-b.dist) as item}
                    <span class="badge queue">{item.id}({item.dist === Infinity ? '∞' : item.dist})</span>
                {/each}
            </div>
        </div>
        <div class="stat-item">
            <strong>Jarak Terpendek (d):</strong>
            <div class="dist-list">
                {#each nodes as node}
                    <div class="dist-row">
                        <span>Node {node.id}:</span>
                        <span class="bold">{distances[node.id] === Infinity ? '∞' : distances[node.id]}</span>
                    </div>
                {/each}
            </div>
        </div>
    </div>

    <p class="description">{stepDescription}</p>

    <GraphVisualizer 
        {nodes} 
        {edges} 
        directed={true} 
        highlightedNodes={processed}
        {activeNode}
        nodeLabels={distances}
    />

    <GraphLegend items={[
        { color: 'var(--color-surface-elevated)', label: 'Belum Terjangkau' },
        { color: 'var(--color-accent)', label: 'Node Aktif' },
        { color: 'var(--color-link)', label: 'Sudah Permanen' },
        { color: 'var(--color-link)', label: 'Jarak Terpendek', type: 'node' }
    ]} />
</div>

<style>
    .simulator-container {
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        padding: 1.5rem;
        background: var(--color-surface-elevated);
    }
    .controls { display: flex; gap: 1rem; margin-bottom: 1.5rem; }
    .btn { padding: 0.6rem 1.2rem; border-radius: var(--radius); font-weight: 700; cursor: pointer; border: none; }
    .primary { background: var(--color-surface-muted); color: var(--color-ink); }
    .secondary { border: 1px solid var(--color-line); background: var(--color-surface-elevated); color: var(--color-ink); }
    .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem; }
    .stat-item { background: var(--color-surface-soft); padding: 0.8rem; border-radius: var(--radius); }
    .list { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.4rem; }
    .badge { padding: 0.2rem 0.6rem; border-radius: var(--radius-sm); font-size: 0.8rem; font-weight: bold; }
    .queue { background: var(--color-status-wip); color: var(--color-text-on-wip); }
    .dist-list { margin-top: 0.5rem; font-size: 0.9rem; }
    .dist-row { display: flex; justify-content: space-between; padding: 2px 0; }
    .bold { font-weight: bold; color: var(--color-callout-info-text); }
    .description { margin: 1rem 0; font-style: italic; color: var(--color-ink-muted); min-height: 2.5em; }
</style>
