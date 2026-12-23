<script lang="ts">
    import {
        ArrowLeft,
        ArrowRight,
        BookOpen,
        BookOpenText,
        Bot,
        Brain,
        BrainCircuit,
        Car,
        CalendarDays,
        ChartColumn,
        Check,
        Code2,
        Compass,
        Copy,
        Calculator,
        FileText,
        Globe,
        Home,
        Info,
        Lightbulb,
        Maximize2,
        Minimize2,
        Moon,
        NotebookPen,
        PenLine,
        Pickaxe,
        Save,
        Scale,
        Shield,
        ShieldAlert,
        Sparkles,
        SunMedium,
        Trash2,
        TriangleAlert,
        User,
        Workflow,
        X,
        ExternalLink,
    } from "lucide-svelte";

    interface Props {
        name: string;
        size?: number;
    }

    let { name, size = 20 }: Props = $props();

    // Plain strokes of the shell: menu, more, chevrons, search
    const STROKES: Record<string, string> = {
        menu: "M2.5 4.5h11M2.5 8h11M2.5 11.5h11",
        more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
        "chevron-left": "m10 3-5 5 5 5",
        "chevron-right": "m6 3 5 5-5 5",
        "chevron-down": "m3 6 5 5 5-5",
        search: "M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM10.7 10.7 14 14",
    };
</script>

{#if name === "home"}
    <Home size={size} strokeWidth={2} />
{:else if name === "notebook"}
    <NotebookPen size={size} strokeWidth={2} />
{:else if name === "semester"}
    <BookOpen size={size} strokeWidth={2} />
{:else if name === "topic-catatan"}
    <FileText size={size} strokeWidth={2} />
{:else if name === "topic-visual"}
    <ChartColumn size={size} strokeWidth={2} />
{:else if name === "topic-praktek"}
    <Code2 size={size} strokeWidth={2} />
{:else if name === "topic-soal"}
    <NotebookPen size={size} strokeWidth={2} />
{:else if name === "subject-algoritma"}
    <Calculator size={size} strokeWidth={2} />
{:else if name === "subject-machine-learning"}
    <BrainCircuit size={size} strokeWidth={2} />
{:else if name === "subject-ai-lanjut"}
    <BrainCircuit size={size} strokeWidth={2} />
{:else if name === "subject-optimasi"}
    <ChartColumn size={size} strokeWidth={2} />
{:else if name === "subject-tren-perangkat-lunak"}
    <Globe size={size} strokeWidth={2} />
{:else if name === "subject-bahasa-inggris"}
    <BookOpenText size={size} strokeWidth={2} />
{:else if name === "subject-toefl-preparation"}
    <NotebookPen size={size} strokeWidth={2} />
{:else if name === "subject-permobilan"}
    <Car size={size} strokeWidth={2} />
{:else if name === "subject-sistem-terdistribusi"}
    <Globe size={size} strokeWidth={2} />
{:else if name === "subject-data-mining"}
    <Pickaxe size={size} strokeWidth={2} />
{:else if name === "subject-keamanan-informasi"}
    <Shield size={size} strokeWidth={2} />
{:else if name === "subject-vibe-coding"}
    <Sparkles size={size} strokeWidth={2} />
{:else if name === "subject-microsoft-automation"}
    <Workflow size={size} strokeWidth={2} />
{:else if name === "subject-dalam-proses"}
    <Compass size={size} strokeWidth={2} />
{:else if name === "subject-metodologi-riset"}
    <PenLine size={size} strokeWidth={2} />
{:else if name === "callout-tip"}
    <Lightbulb size={size} strokeWidth={2} />
{:else if name === "callout-warning"}
    <TriangleAlert size={size} strokeWidth={2} />
{:else if name === "callout-info"}
    <Info size={size} strokeWidth={2} />
{:else if name === "callout-danger"}
    <ShieldAlert size={size} strokeWidth={2} />
{:else if name === "copy"}
    <Copy size={size} strokeWidth={2} />
{:else if name === "check"}
    <Check size={size} strokeWidth={2} />
{:else if name === "close"}
    <X size={size} strokeWidth={2} />
{:else if name === "save"}
    <Save size={size} strokeWidth={2} />
{:else if name === "maximize"}
    <Maximize2 size={size} strokeWidth={2} />
{:else if name === "minimize"}
    <Minimize2 size={size} strokeWidth={2} />
{:else if name === "theme-light"}
    <SunMedium size={size} strokeWidth={2} />
{:else if name === "theme-dark"}
    <Moon size={size} strokeWidth={2} />
{:else if name === "trash"}
    <Trash2 size={size} strokeWidth={2} />
{:else if name === "page"}
    <BookOpenText size={size} strokeWidth={2} />
{:else if name === "note"}
    <PenLine size={size} strokeWidth={2} />
{:else if name === "edit"}
    <PenLine size={size} strokeWidth={2} />
{:else if name === "overview"}
    <CalendarDays size={size} strokeWidth={2} />
{:else if name === "topics"}
    <BookOpenText size={size} strokeWidth={2} />
{:else if name === "arrow-left"}
    <ArrowLeft size={size} strokeWidth={2} />
{:else if name === "arrow-right"}
    <ArrowRight size={size} strokeWidth={2} />
{:else if name === "ai-brain"}
    <Brain size={size} strokeWidth={2} />
{:else if name === "ai-scale"}
    <Scale size={size} strokeWidth={2} />
{:else if name === "ai-user"}
    <User size={size} strokeWidth={2} />
{:else if name === "ai-bot"}
    <Bot size={size} strokeWidth={2} />
{:else if name === "popout"}
    <ExternalLink size={size} strokeWidth={2} />
{:else if name in STROKES}
    <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"><path d={STROKES[name]} /></svg
    >
{/if}

<style>
    :global(svg) {
        display: block;
    }
</style>