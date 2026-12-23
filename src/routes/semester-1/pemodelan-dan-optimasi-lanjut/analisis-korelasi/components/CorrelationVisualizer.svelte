<script lang="ts">
    type Point = { x: number; y: number };

    let data: Point[] = [
        { x: 10, y: 15 },
        { x: 20, y: 25 },
        { x: 30, y: 35 },
        { x: 40, y: 45 },
        { x: 50, y: 55 }
    ];

    const chartW = 500;
    const chartH = 300;
    const pad = 40;

    function calculatePearson(pts: Point[]): number {
        const n = pts.length;
        if (n < 2) return 0;

        const meanX = pts.reduce((sum, p) => sum + p.x, 0) / n;
        const meanY = pts.reduce((sum, p) => sum + p.y, 0) / n;

        let num = 0;
        let denX = 0;
        let denY = 0;

        for (const p of pts) {
            const dx = p.x - meanX;
            const dy = p.y - meanY;
            num += dx * dy;
            denX += dx * dx;
            denY += dy * dy;
        }

        const den = Math.sqrt(denX * denY);
        return den === 0 ? 0 : num / den;
    }

    $: r = calculatePearson(data);

    function setPreset(type: 'pos' | 'neg' | 'none' | 'perfect') {
        if (type === 'perfect') {
            data = [
                { x: 10, y: 10 },
                { x: 20, y: 20 },
                { x: 30, y: 30 },
                { x: 40, y: 40 },
                { x: 50, y: 50 }
            ];
        } else if (type === 'pos') {
            data = [
                { x: 10, y: 12 },
                { x: 20, y: 28 },
                { x: 30, y: 32 },
                { x: 40, y: 48 },
                { x: 50, y: 52 }
            ];
        } else if (type === 'neg') {
            data = [
                { x: 10, y: 50 },
                { x: 20, y: 38 },
                { x: 30, y: 32 },
                { x: 40, y: 22 },
                { x: 50, y: 10 }
            ];
        } else {
            data = Array.from({ length: 6 }, (_, i) => ({
                x: 10 + i * 8,
                y: 10 + Math.random() * 40
            }));
        }
    }

    function sx(val: number) {
        return pad + (val / 60) * (chartW - 2 * pad);
    }
    function sy(val: number) {
        return chartH - pad - (val / 60) * (chartH - 2 * pad);
    }

    let draggingIdx: number | null = null;
    let svgEl: SVGSVGElement;

    function handleMouseDown(i: number) {
        draggingIdx = i;
    }

    function handleMouseMove(e: MouseEvent) {
        if (draggingIdx === null) return;
        const rect = svgEl.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Reverse sx and sy
        const xVal = ((mouseX - pad) / (chartW - 2 * pad)) * 60;
        const yVal = ((chartH - pad - mouseY) / (chartH - 2 * pad)) * 60;

        data[draggingIdx] = {
            x: Math.max(0, Math.min(60, xVal)),
            y: Math.max(0, Math.min(60, yVal))
        };
    }

    function handleGlobalUp() {
        draggingIdx = null;
    }
</script>

<svelte:window onmouseup={handleGlobalUp} onmousemove={handleMouseMove} />

<div class="viz-container">
    <div class="header">
        <div class="r-value" class:positive={r > 0.5} class:negative={r < -0.5} class:neutral={Math.abs(r) <= 0.5}>
            r = {r.toFixed(4)}
        </div>
        <div class="interpretation">
            {#if r > 0.9} Sangat Kuat (Positif)
            {:else if r > 0.7} Kuat (Positif)
            {:else if r > 0.3} Moderat (Positif)
            {:else if r > -0.3} Lemah / Tidak Ada
            {:else if r > -0.7} Moderat (Negatif)
            {:else if r > -0.9} Kuat (Negatif)
            {:else} Sangat Kuat (Negatif)
            {/if}
        </div>
    </div>

    <svg 
        bind:this={svgEl}
        viewBox="0 0 {chartW} {chartH}"
        class:dragging={draggingIdx !== null}
    >
        <!-- Grid -->
        {#each Array(7) as _, i}
            {@const val = i * 10}
            <line x1={sx(val)} y1={pad} x2={sx(val)} y2={chartH - pad} stroke="var(--color-line)" stroke-width="1" />
            <line x1={pad} y1={sy(val)} x2={chartW - pad} y2={sy(val)} stroke="var(--color-line)" stroke-width="1" />
            <text x={sx(val)} y={chartH - pad + 15} font-size="10" text-anchor="middle" fill="var(--color-ink-soft)">{val}</text>
            <text x={pad - 10} y={sy(val) + 4} font-size="10" text-anchor="end" fill="var(--color-ink-soft)">{val}</text>
        {/each}

        <!-- Axes -->
        <line x1={pad} y1={chartH - pad} x2={chartW - pad} y2={chartH - pad} stroke="var(--color-ink-muted)" stroke-width="2" />
        <line x1={pad} y1={pad} x2={pad} y2={chartH - pad} stroke="var(--color-ink-muted)" stroke-width="2" />

        <!-- Points -->
        {#each data as p, i}
            <circle 
                cx={sx(p.x)} 
                cy={sy(p.y)} 
                r={draggingIdx === i ? 8 : 6}
                class="point"
                class:active={draggingIdx === i}
                role="button"
                tabindex="0"
                onmousedown={() => handleMouseDown(i)}
            />
        {/each}
    </svg>

    <div class="controls">
        <button onclick={() => setPreset('perfect')}>Perfect Positive</button>
        <button onclick={() => setPreset('pos')}>Strong Positive</button>
        <button onclick={() => setPreset('neg')}>Strong Negative</button>
        <button onclick={() => setPreset('none')}>Random</button>
    </div>
    <p class="hint">Geser titik-titik di atas untuk melihat perubahan nilai r secara real-time.</p>
</div>

<style>
    .viz-container {
        background: var(--color-surface-elevated);
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        padding: 1.5rem;
        margin: 1.5rem 0;
    }

    .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
    }

    .r-value {
        font-family: var(--font-mono);
        font-size: 1.5rem;
        font-weight: 700;
        padding: 0.5rem 1rem;
        border-radius: var(--radius);
    }

    .positive { background: var(--color-status-success-soft); color: var(--color-status-success-text); }
    .negative { background: var(--color-status-warning-soft); color: var(--color-status-warning-text); }
    .neutral { background: var(--color-surface-soft); color: var(--color-ink-muted); }

    .interpretation {
        font-weight: 600;
        color: var(--color-ink-muted);
    }

    svg {
        width: 100%;
        height: auto;
        cursor: crosshair;
        overflow: visible;
    }

    svg.dragging {
        cursor: grabbing;
    }

    .point {
        fill: var(--color-link);
        stroke: var(--color-surface-elevated);
        stroke-width: 2;
        cursor: grab;
        transition: r 0.2s, fill 0.2s;
    }

    .point:hover {
        fill: var(--color-link);
        r: 8;
    }

    .point.active {
        fill: var(--color-link);
        cursor: grabbing;
    }

    .controls {
        display: flex;
        gap: 0.5rem;
        margin-top: 1rem;
        flex-wrap: wrap;
    }

    button {
        padding: 0.4rem 0.8rem;
        border-radius: var(--radius-sm);
        border: 1px solid var(--color-line);
        background: var(--color-surface-elevated);
        font-size: 0.875rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.2s;
        color: var(--color-ink);
    }

    button:hover {
        background: var(--color-line);
        border-color: var(--color-note-lines);
    }

    .hint {
        font-size: 0.8rem;
        color: var(--color-ink-soft);
        margin-top: 0.5rem;
        text-align: center;
    }
</style>
