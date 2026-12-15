// Spelling Module - audio dictation, not multiple choice.
//
// The real CritiCall spelling category plays a word aloud and has you type
// it - production from audio, not picking the correctly-spelled option out
// of 4 visually similar choices. The old multiple-choice version made this
// meaningfully easier than the real thing (and had 3 data bugs where the
// wrong-answer options accidentally duplicated each other - see
// js/data/question-bank.js). This version reuses the same single-play
// audio widget as the other audio-based modules, and the word's own
// `incorrect` variants (QuestionBank.spelling) are kept for a "watch out
// for" tip in the practice feedback instead of being thrown away.

// Audio dictation with no sentence context can't disambiguate a true
// homophone - "weather" and "whether" sound identical, so a student who
// guesses right has no way to actually know which one was meant until
// after they've already answered. Found by testing: this is the one true
// homophone collision in the 98-word bank (checked the rest by hand; things
// like "precede"/"proceed" or "thorough"/"through" are commonly confused in
// writing but don't actually sound alike). Gives the ambiguous word(s) a
// short disambiguating phrase instead of the bare "spell the following
// word" carrier everything else uses.
const SPELLING_CONTEXT_HINTS = {
    weather: "Spell the following word, as in today's weather forecast: weather."
};

// Several words here have a second, equally correct spelling that's a
// regional convention rather than a different word - and sound completely
// identical to it, so audio can't tell you which one is wanted any more
// than it could for a true homophone. Matters specifically because this is
// a Canadian college: Canadian English commonly accepts "licence",
// "judgement", "acknowledgement", "jewellery", and "manoeuvre" alongside
// the American spellings this bank happens to use, and a student shouldn't
// be marked wrong for a spelling convention their own country teaches.
const SPELLING_ACCEPTABLE_ALTERNATES = {
    license: ['licence'],
    judgment: ['judgement'],
    acknowledgment: ['acknowledgement'],
    jewelry: ['jewellery'],
    maneuver: ['manoeuvre']
};

const spellingModule = {
    name: "Spelling",
    selectedWords: [],
    currentWord: 0,
    results: {
        correct: 0,
        total: 0
    },
    // Set to true by js/test-engine.js for the graded test - see
    // js/modules/audio-data-entry.js for the fuller explanation.
    testMode: false,

    init(questionCount) {
        this.selectedWords = getRandomQuestions(QuestionBank.spelling, questionCount);
        this.currentWord = 0;
        this.results = {
            correct: 0,
            total: questionCount
        };
    },

    render(container, questionCount, onComplete) {
        // Safety check: ensure getRandomQuestions is available
        if (typeof getRandomQuestions === 'undefined') {
            console.warn('⚠️ Spelling waiting for question bank to load...');
            setTimeout(() => this.render(container, questionCount, onComplete), 50);
            return;
        }

        this.init(questionCount);
        this.onComplete = onComplete;
        this.container = container;
        this.showWord();
    },

    showWord() {
        if (this.currentWord >= this.selectedWords.length) {
            this.finish();
            return;
        }

        const wordData = this.selectedWords[this.currentWord];
        const wordNum = this.currentWord + 1;
        const total = this.selectedWords.length;

        this.container.innerHTML = `
            <div class="spelling-module">
                <div class="progress-indicator">
                    <p>Word ${wordNum} of ${total}</p>
                    <div class="progress-bar-slim">
                        <div class="progress-fill" style="width: ${(wordNum / total) * 100}%"></div>
                    </div>
                </div>

                <h3 style="text-align: center;">🔊 Listen carefully, then type the word</h3>
                <div id="spellingAudioSlot"></div>
                <div class="data-entry-form" id="spellingAnswerArea" style="display: none;">
                    <div class="form-row">
                        <label>Spell the word:</label>
                        <input type="text" id="spellingAnswerInput" placeholder="Type what you heard" autocomplete="off" autocapitalize="off" spellcheck="false">
                    </div>
                    <div style="text-align: center; margin-top: 15px;">
                        <button class="btn btn-success" id="spellingSubmitBtn">Submit Answer</button>
                    </div>
                </div>
            </div>
        `;

        const script = SPELLING_CONTEXT_HINTS[wordData.word.toLowerCase()]
            || `Spell the following word: ${wordData.word}.`;

        buildAudioPlayerUI(this.container.querySelector('#spellingAudioSlot'), { script }, {
            onEnded: () => {
                const area = this.container.querySelector('#spellingAnswerArea');
                area.style.display = 'block';
                const input = this.container.querySelector('#spellingAnswerInput');
                input.focus();
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') this.submitAnswer();
                });
            }
        });

        this.container.querySelector('#spellingSubmitBtn').addEventListener('click', () => this.submitAnswer());
    },

    submitAnswer() {
        const input = this.container.querySelector('#spellingAnswerInput');
        const userAnswer = input.value.trim();
        if (!userAnswer) {
            alert('Please type the word before submitting.');
            return;
        }

        const wordData = this.selectedWords[this.currentWord];
        const typed = userAnswer.toLowerCase();
        const target = wordData.word.toLowerCase();
        const alternates = SPELLING_ACCEPTABLE_ALTERNATES[target] || [];
        const correct = typed === target || alternates.includes(typed);

        if (correct) {
            this.results.correct++;
        }

        this.showFeedback(correct, wordData, userAnswer);
    },

    showFeedback(correct, wordData, userAnswer) {
        const statusClass = correct ? 'success' : 'warning';
        const statusIcon = correct ? '✓' : '✗';
        const tip = wordData.incorrect && wordData.incorrect.length
            ? wordData.incorrect[Math.floor(Math.random() * wordData.incorrect.length)]
            : null;
        // If they used an accepted alternate (e.g. "licence" for "license"),
        // don't show a DIFFERENT spelling as "the correct spelling" right
        // next to a "Correct!" banner - that reads as a contradiction even
        // though both are genuinely right.
        const usedAlternate = correct && userAnswer.toLowerCase() !== wordData.word.toLowerCase();

        this.container.innerHTML = `
            <div class="scenario-feedback ${statusClass}">
                <div class="feedback-header">
                    <h2>${statusIcon} ${correct ? 'Correct!' : 'Incorrect'}</h2>
                    ${!this.testMode ? `
                        ${usedAlternate
                            ? `<h3>Accepted - "${userAnswer}" is a valid alternate spelling of "${wordData.word}".</h3>`
                            : `<h3>The correct spelling is: <strong>${wordData.word}</strong></h3>`
                        }
                        ${!correct && tip ? `<p style="color: #666;">You typed: "${userAnswer}" - watch out for the common mistake "${tip}" too.</p>` : ''}
                    ` : ''}
                </div>

                <div class="module-actions">
                    <button onclick="spellingModule.nextWord()" class="primary-btn">
                        Next Word →
                    </button>
                </div>
            </div>
        `;
    },

    nextWord() {
        this.currentWord++;
        this.showWord();
    },

    finish() {
        const accuracy = (this.results.correct / this.results.total) * 100;

        const finalResults = {
            moduleId: 'spelling',
            accuracy: accuracy,
            correctAnswers: this.results.correct,
            totalQuestions: this.results.total,
            score: accuracy
        };

        if (this.onComplete) {
            this.onComplete(finalResults);
        }
    }
};

window.spellingModule = spellingModule;
