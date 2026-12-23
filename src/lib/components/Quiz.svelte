<script lang="ts">
    import ThemeIcon from "$lib/components/ThemeIcon.svelte";

    interface Question {
        question: string;
        options: string[];
        correctIndex: number;
        explanation?: string;
    }

    interface Props {
        title?: string;
        questions: Question[];
    }

    let { title = "Kuis Kilat", questions }: Props = $props();

    let currentQuestion = $state(0);
    let selectedOption: number | null = $state(null);
    let isSubmitted = $state(false);
    let score = $state(0);
    let showResult = $state(false);

    function selectOption(index: number) {
        if (!isSubmitted) {
            selectedOption = index;
        }
    }

    function checkAnswer() {
        if (selectedOption === null) return;

        isSubmitted = true;
        if (selectedOption === questions[currentQuestion].correctIndex) {
            score++;
        }
    }

    function nextQuestion() {
        if (currentQuestion < questions.length - 1) {
            currentQuestion++;
            selectedOption = null;
            isSubmitted = false;
        } else {
            showResult = true;
        }
    }

    function resetQuiz() {
        currentQuestion = 0;
        selectedOption = null;
        isSubmitted = false;
        score = 0;
        showResult = false;
    }
</script>

<div class="quiz-container">
    <header class="quiz-header">
        <h3>{title}</h3>
        {#if !showResult}
            <span class="progress"
                aria-label="Soal {currentQuestion + 1} dari {questions.length}"
                >{currentQuestion + 1}/{questions.length}</span
            >
        {/if}
    </header>

    <div class="quiz-content">
        {#if showResult}
            <div class="result-card">
                <p class="score">
                    <b>{Math.round((score / questions.length) * 100)}</b>
                    Benar {score} dari {questions.length}
                </p>
                <button class="action-btn restart" onclick={resetQuiz}>Ulangi</button>
            </div>
        {:else}
            <!-- Question -->
            <div class="question-block">
                <p class="question-text">
                    {questions[currentQuestion].question}
                </p>

                <div class="options-list">
                    {#each questions[currentQuestion].options as option, i}
                        <button
                            class="option-btn"
                            class:selected={selectedOption === i}
                            class:correct={isSubmitted &&
                                i === questions[currentQuestion].correctIndex}
                            class:wrong={isSubmitted &&
                                selectedOption === i &&
                                i !== questions[currentQuestion].correctIndex}
                            disabled={isSubmitted}
                            onclick={() => selectOption(i)}
                        >
                            <span class="opt-letter"
                                >{String.fromCharCode(65 + i)}</span
                            >
                            <span class="opt-text">{option}</span>

                            {#if isSubmitted}
                                {#if i === questions[currentQuestion].correctIndex}
                                    <span class="status-icon"><ThemeIcon name="check" size={14} /></span>
                                {:else if selectedOption === i}
                                    <span class="status-icon"><ThemeIcon name="close" size={14} /></span>
                                {/if}
                            {/if}
                        </button>
                    {/each}
                </div>
            </div>

            <!-- Feedback / Explanation -->
            {#if isSubmitted}
                <div
                    class="explanation"
                    class:correct={selectedOption ===
                        questions[currentQuestion].correctIndex}
                >
                    <strong>
                        {selectedOption ===
                        questions[currentQuestion].correctIndex
                            ? "Benar"
                            : "Kurang tepat"}
                    </strong>
                    {#if questions[currentQuestion].explanation}
                        <p>{questions[currentQuestion].explanation}</p>
                    {/if}
                </div>

                <div class="actions">
                    <button class="action-btn next" onclick={nextQuestion}>
                        {currentQuestion < questions.length - 1
                            ? "Lanjut"
                            : "Hasil"}
                    </button>
                </div>
            {:else}
                <div class="actions">
                    <button
                        class="action-btn submit"
                        disabled={selectedOption === null}
                        onclick={checkAnswer}
                    >
                        Cek
                    </button>
                </div>
            {/if}
        {/if}
    </div>
</div>

<style>
    .quiz-container {
        max-width: 600px;
        margin: 2rem auto;
        padding: 1.25rem;
        background: var(--color-surface);
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
    }

    .quiz-header {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 12px;
        margin-bottom: 0.75rem;
    }

    .quiz-header h3 {
        margin: 0;
    }

    .progress {
        flex: none;
        font: 500 0.8125rem var(--font-mono);
        color: var(--color-ink-soft);
    }

    .question-text {
        margin-bottom: 1rem;
        font-size: 1.0625rem;
        line-height: 1.6;
    }

    .options-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .option-btn {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 48px;
        padding: 10px 14px;
        background: var(--color-surface-elevated);
        border: 1px solid var(--color-line);
        border-radius: var(--radius);
        color: var(--color-ink);
        font: 400 0.9375rem/1.5 var(--font-body);
        text-align: left;
    }

    .option-btn:disabled {
        opacity: 1;
    }

    .option-btn:hover:not(:disabled) {
        border-color: var(--color-note-lines);
    }

    .option-btn.selected {
        border-color: var(--color-ink);
        box-shadow: inset 0 0 0 1px var(--color-ink);
    }

    .option-btn.correct {
        border-color: var(--color-status-done);
        box-shadow: none;
        background: var(--color-status-success-soft);
        color: var(--color-status-success-text);
    }

    .option-btn.wrong {
        border-color: var(--color-status-warning-border);
        box-shadow: none;
        background: var(--color-status-warning-soft);
        color: var(--color-status-warning-text);
    }

    .opt-letter {
        flex: none;
        width: 1rem;
        font: 700 0.875rem var(--font-display);
    }

    .opt-text {
        flex: 1;
    }

    .actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 1rem;
    }

    .action-btn {
        min-height: 44px;
        padding: 0 18px;
        border: 0;
        border-radius: var(--radius);
        background: var(--color-surface-muted);
        color: var(--color-ink);
        font-size: 0.9375rem;
    }

    .action-btn:hover:not(:disabled) {
        background: var(--color-line);
    }

    .explanation {
        margin-top: 0.75rem;
        padding: 0.875rem 1rem;
        border-radius: var(--radius);
        background: var(--color-status-warning-soft);
        color: var(--color-status-warning-text);
        font-size: 0.9375rem;
    }

    .explanation.correct {
        background: var(--color-status-success-soft);
        color: var(--color-status-success-text);
    }

    .explanation p {
        margin: 0.25rem 0 0;
        line-height: 1.6;
    }

    .result-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
    }

    .score {
        margin: 0;
        line-height: 1.3;
        color: var(--color-ink-muted);
    }

    .score b {
        display: block;
        font: 800 2.25rem/1.1 var(--font-display);
        color: var(--color-ink);
    }
</style>
