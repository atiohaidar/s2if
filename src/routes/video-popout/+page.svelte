<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { page } from "$app/state";
  import { Play, Pause } from "lucide-svelte";
  import { browser } from "$app/environment";

  let videoId = $derived(browser ? page.url.searchParams.get("videoId") || "" : "");
  let chapters = $state<Array<{ title: string; time: string; seconds: number }>>([]);
  
  let player: any = $state(null);
  let playerReady = $state(false);
  let isPlaying = $state(false);
  let activeChapterIdx = $state(0);
  let channel: BroadcastChannel | null = null;
  let trackInterval: ReturnType<typeof setInterval> | null = null;
  let chapterListRef: HTMLUListElement | null = $state(null);

  onMount(() => {
    // Set default browser title
    document.title = "Video";

    // 1. Fetch chapters list from sessionStorage
    const storedChapters = sessionStorage.getItem("popout-chapters-" + videoId);
    if (storedChapters) {
      try {
        chapters = JSON.parse(storedChapters);
        document.title = `Video: ${chapters[0]?.title || "S2IF"}`;
      } catch (e) {
        console.error("Failed to parse chapters", e);
      }
    }

    // 2. Initialize BroadcastChannel (Namespaced by videoId!)
    channel = new BroadcastChannel("s2if-video-sync-" + videoId);
    
    // 3. Listen for seek requests from the main notebook window
    channel.onmessage = (event) => {
      if (event.data.type === "seekTo") {
        if (player && playerReady) {
          player.seekTo(event.data.seconds, true);
          player.playVideo();
        }
      }
    };

    // 4. Load player and start tracking
    loadPlayer();
    trackInterval = setInterval(updateActiveChapterAndBroadcast, 500);

    return () => {
      if (trackInterval) clearInterval(trackInterval);
      channel?.close();
    };
  });

  function loadPlayer() {
    const win = window as any;

    function createPlayer() {
      const el = document.getElementById("popout-yt-player");
      if (!el) {
        setTimeout(createPlayer, 100);
        return;
      }
      player = new win.YT.Player("popout-yt-player", {
        videoId,
        playerVars: {
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            playerReady = true;
          },
          onStateChange: (e: any) => {
            isPlaying = e.data === 1;
          },
        },
      });
    }

    if (win.YT?.Player) {
      createPlayer();
    } else {
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
      const prev = win.onYouTubeIframeAPIReady;
      win.onYouTubeIframeAPIReady = () => {
        prev?.();
        createPlayer();
      };
    }
  }

  function updateActiveChapterAndBroadcast() {
    if (!player || !playerReady || typeof player.getCurrentTime !== "function") return;
    try {
      const t = player.getCurrentTime();
      let newIdx = activeChapterIdx;
      for (let i = chapters.length - 1; i >= 0; i--) {
        if (t >= chapters[i].seconds) {
          newIdx = i;
          break;
        }
      }

      if (newIdx !== activeChapterIdx) {
        activeChapterIdx = newIdx;
        if (chapterListRef) {
          const activeLi = chapterListRef.children[activeChapterIdx] as HTMLElement;
          if (activeLi) {
            activeLi.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }
      }

      // Broadcast current ticks to the main page
      channel?.postMessage({
        type: "tick",
        seconds: t,
      });
    } catch {
      // player state not ready
    }
  }

  function handleChapterClick(seconds: number) {
    if (player && playerReady) {
      player.seekTo(seconds, true);
      player.playVideo();
    }
  }

  function togglePlayPause() {
    if (!player || !playerReady) return;
    if (player.getPlayerState() === 1) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  }
</script>

<div class="popout-video-container">
  <!-- Player wrapper -->
  <div class="player-wrapper">
    <div id="popout-yt-player" class="player-embed"></div>
  </div>

  <!-- Controls -->
  {#if playerReady}
    <div class="popout-controls">
      <button class="play-btn" onclick={togglePlayPause} aria-label={isPlaying ? 'Jeda' : 'Putar'}>
        {#if isPlaying}<Pause size={14} />{:else}<Play size={14} />{/if}
      </button>
      <span class="chapter-label">
        {chapters[activeChapterIdx]?.title ?? ""}
      </span>
    </div>
  {:else}
    <p class="status" role="status">Menghubungkan</p>
  {/if}

  <!-- Timeline chapters -->
  {#if chapters.length > 0}
    <ul bind:this={chapterListRef} class="chapter-list">
      {#each chapters as chapter, i}
        <li
          class:active={i === activeChapterIdx && playerReady}
          class:passed={i < activeChapterIdx && playerReady}
        >
          <button class="chapter-btn" onclick={() => handleChapterClick(chapter.seconds)}>
            <span class="chapter-time">{chapter.time}</span>
            <span>{chapter.title}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .popout-video-container {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: var(--color-surface);
    color: var(--color-ink);
    overflow: hidden;
  }

  .player-wrapper {
    aspect-ratio: 16 / 9;
    width: 100%;
    background: var(--color-inverse);
    flex-shrink: 0;
  }

  .player-wrapper :global(iframe) {
    width: 100% !important;
    height: 100% !important;
  }

  .status {
    margin: 0;
    padding: 12px 16px;
    font-size: 0.875rem;
    color: var(--color-ink-soft);
  }

  .popout-controls {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 16px 4px 6px;
    border-bottom: 1px solid var(--color-line);
    flex-shrink: 0;
  }

  .play-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: none;
    color: var(--color-ink);
    flex-shrink: 0;
  }

  .play-btn:hover {
    background: var(--color-surface-soft);
  }

  .chapter-label {
    min-width: 0;
    font: 700 0.875rem/1.4 var(--font-display);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .chapter-list {
    flex: 1;
    overflow-y: auto;
    margin: 0;
    padding: 6px;
    list-style: none;
  }

  .chapter-list li {
    margin: 0;
    padding: 0;
  }

  .chapter-btn {
    display: flex;
    align-items: baseline;
    gap: 12px;
    width: 100%;
    min-height: 44px;
    padding: 9px 10px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--color-ink-muted);
    font: 400 0.875rem/1.45 var(--font-body);
    text-align: left;
  }

  .chapter-btn:hover {
    background: var(--color-surface-soft);
  }

  li.active .chapter-btn {
    background: var(--color-surface-muted);
    color: var(--color-ink);
    font-weight: 600;
  }

  .chapter-time {
    flex: none;
    min-width: 40px;
    font: 500 0.8125rem var(--font-mono);
    color: var(--color-ink-soft);
  }

  li.passed .chapter-time {
    color: var(--color-status-success-text);
  }

  li.active .chapter-time {
    color: inherit;
  }
</style>
