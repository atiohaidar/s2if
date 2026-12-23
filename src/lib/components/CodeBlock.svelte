<script lang="ts">
    import Prism from "prismjs";
    import "prismjs/themes/prism-tomorrow.css";
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";
    // Import languages
    import "prismjs/components/prism-python";
    import "prismjs/components/prism-javascript";
    import "prismjs/components/prism-typescript";
    import "prismjs/components/prism-css";
    import "prismjs/components/prism-markup";
    import "prismjs/components/prism-bash";
    import "prismjs/components/prism-json";

    interface Props {
        code: string;
        language?: string;
        filename?: string;
    }

    let { code, language = "javascript", filename }: Props = $props();
    let copied = $state(false);

    // Get highlighted HTML
    const highlightedCode = $derived(() => {
        const grammar = Prism.languages[language] || Prism.languages.javascript;
        return Prism.highlight(code, grammar, language);
    });

    function copyCode() {
        navigator.clipboard.writeText(code);
        copied = true;
        setTimeout(() => {
            copied = false;
        }, 2000);
    }
</script>

<div class="code-block">
    <div class="code-header">
        <span class="code-meta">{filename ?? language}</span>
        <button class="copy-btn" onclick={copyCode} class:copied>
            <ThemeIcon name={copied ? "check" : "copy"} size={14} />
            <span>{copied ? "Tersalin" : "Salin"}</span>
        </button>
    </div>
    <div class="code-wrapper">
        <pre class="language-{language}"><code class="language-{language}"
                >{@html highlightedCode()}</code
            ></pre>
    </div>
</div>

<style>
    .code-block {
        margin: 1.5rem 0;
        overflow: hidden;
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        background: var(--color-surface-elevated);
    }

    .code-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 4px 6px 4px 14px;
        border-bottom: 1px solid var(--color-line);
    }

    .code-meta {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font: 0.8125rem var(--font-mono);
        color: var(--color-ink-soft);
    }

    .copy-btn {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 10px;
        border: 0;
        border-radius: 8px;
        background: none;
        color: var(--color-ink-muted);
        font-size: 0.8125rem;
    }

    .copy-btn:hover {
        background: var(--color-surface-soft);
        color: var(--color-ink);
    }

    .copy-btn.copied {
        color: var(--color-status-success-text);
    }

    .code-wrapper {
        max-height: 500px;
        overflow: auto;
    }

    .code-wrapper pre {
        margin: 0;
        padding: 1rem;
        overflow-x: auto;
        background: none;
        line-height: 1.7;
    }

    .code-wrapper pre code {
        font-family: var(--font-mono);
        font-size: 0.875rem;
        white-space: pre;
        color: var(--color-ink);
    }

    /* Syntax colours for both themes, over the ones Prism ships */
    .code-wrapper :global(.token) {
        color: var(--color-ink);
    }

    .code-wrapper :global(:is(.token.comment, .token.prolog, .token.doctype, .token.cdata)) {
        color: var(--color-ink-soft);
    }

    .code-wrapper :global(:is(.token.punctuation, .token.operator)) {
        color: var(--color-ink-muted);
    }

    .code-wrapper :global(:is(.token.keyword, .token.atrule, .token.important, .token.tag, .token.selector)) {
        color: var(--color-plum-text);
        font-weight: 500;
    }

    .code-wrapper :global(:is(.token.string, .token.char, .token.attr-value, .token.triple-quoted-string)) {
        color: var(--color-status-success-text);
    }

    .code-wrapper :global(:is(.token.number, .token.boolean, .token.constant, .token.attr-name)) {
        color: var(--color-callout-warning-text);
    }

    .code-wrapper :global(:is(.token.function, .token.class-name, .token.builtin, .token.property)) {
        color: var(--color-callout-info-text);
        font-weight: 500;
    }
</style>
