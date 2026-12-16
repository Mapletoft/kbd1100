// ADDITIONAL MODULES
// Reading Comprehension and Memory Recall
// (Map Reading, Cross Reference, Multitasking are in map-cross-multi.js)

// Same street-type canonicalization used by js/modules/audio-data-entry.js
// (duplicated rather than shared, matching this codebase's existing
// pattern of modules having no shared-util file) - Memory Recall's bank
// includes a few address-style answers (e.g. "4521 Elmwood Dr, Apt 3B")
// that would otherwise fail a correct answer written as "Drive" instead
// of "Dr". Applied as a whole-word replace before isAnswerCorrect's
// existing punctuation/space stripping.
const MEMORY_STREET_TYPE_ALIASES = {
    street: 'st', avenue: 'ave', court: 'ct', drive: 'dr', road: 'rd',
    boulevard: 'blvd', lane: 'ln', place: 'pl', terrace: 'ter',
    parkway: 'pkwy', circle: 'cir', crescent: 'cres', trail: 'trl'
};

function applyMemoryStreetAbbreviations(str) {
    let result = str;
    for (const [full, abbr] of Object.entries(MEMORY_STREET_TYPE_ALIASES)) {
        result = result.replace(new RegExp(`\\b${full}\\b`, 'gi'), abbr);
    }
    return result;
}

// ===== READING COMPREHENSION MODULE =====
// Real CritiCall pairs each short passage with exactly ONE question before
// moving on - it's a speed-reading check, not a reading-test-style set of
// 2-3 questions per passage. One random question is picked per selected
// passage in init() below (the question bank itself is untouched, so
// nothing is lost - just not all exercised in a single attempt).
const readingComprehensionModule = {
    name: "Reading Comprehension",
    selectedPassages: [],
    currentPassage: 0,
    results: {
        correct: 0,
        total: 0
    },
    // Set to true by js/test-engine.js for the graded test - see
    // js/modules/audio-data-entry.js for the fuller explanation.
    testMode: false,

    init(questionCount) {
        this.selectedPassages = getRandomQuestions(QuestionBankPart2.readingComprehension, questionCount);
        this.selectedPassages.forEach(passage => {
            passage.selectedQuestion = passage.questions[Math.floor(Math.random() * passage.questions.length)];
        });
        this.currentPassage = 0;
        this.results = {
            correct: 0,
            total: this.selectedPassages.length
        };
    },

    render(container, questionCount, onComplete) {
        // Safety check: ensure getRandomQuestions is available
        if (typeof getRandomQuestions === 'undefined') {
            console.warn('⚠️ Reading Comprehension waiting for question bank to load...');
            setTimeout(() => this.render(container, questionCount, onComplete), 50);
            return;
        }
        
        this.init(questionCount);
        this.onComplete = onComplete;
        this.container = container;
        this.showPassage();
    },

    showPassage() {
        if (this.currentPassage >= this.selectedPassages.length) {
            this.finish();
            return;
        }

        const passage = this.selectedPassages[this.currentPassage];
        const passageNum = this.currentPassage + 1;
        const total = this.selectedPassages.length;

        this.container.innerHTML = `
            <div class="reading-comprehension-module">
                <div class="progress-indicator">
                    <p>Passage ${passageNum} of ${total}</p>
                    <div class="progress-bar-slim">
                        <div class="progress-fill" style="width: ${(passageNum / total) * 100}%"></div>
                    </div>
                </div>

                <div class="passage-content">
                    <h3>${passage.title}</h3>
                    <div class="passage-text">
                        ${passage.passage || passage.text}
                    </div>
                </div>

                <div class="module-actions">
                    <button onclick="readingComprehensionModule.startQuestions()" class="primary-btn">
                        Answer Questions →
                    </button>
                </div>
            </div>

            <style>
                .passage-content {
                    background: #f8f9fa;
                    padding: 30px;
                    border-radius: 10px;
                    margin: 20px 0;
                }
                .passage-text {
                    line-height: 1.8;
                    font-size: 16px;
                    color: #2c3e50;
                }
            </style>
        `;
    },

    startQuestions() {
        this.showQuestion();
    },

    showQuestion() {
        const passage = this.selectedPassages[this.currentPassage];
        const question = passage.selectedQuestion;

        this.container.innerHTML = `
            <div class="reading-question-module">
                <div class="progress-indicator">
                    <p>Passage ${this.currentPassage + 1} of ${this.selectedPassages.length}</p>
                </div>

                <div class="question-content">
                    <h4>${question.question}</h4>
                    <div class="answer-options">
                        ${question.options.map((option, index) => `
                            <button onclick="readingComprehensionModule.selectAnswer('${option.replace(/'/g, "\\'")}')"
                                    class="answer-option">
                                ${option}
                            </button>
                        `).join('')}
                    </div>
                </div>
            </div>

            <style>
                .question-content {
                    background: #f8f9fa;
                    padding: 30px;
                    border-radius: 10px;
                    margin: 20px 0;
                }
                .answer-options {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-top: 20px;
                }
                .answer-option {
                    padding: 15px 20px;
                    text-align: left;
                    background: white;
                    border: 2px solid #e0e0e0;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .answer-option:hover {
                    border-color: #667eea;
                    background: #f8f9fa;
                }
            </style>
        `;
    },

    selectAnswer(selectedAnswer) {
        const passage = this.selectedPassages[this.currentPassage];
        const question = passage.selectedQuestion;
        const correctAnswer = question.options[question.correct];
        const correct = selectedAnswer === correctAnswer;

        if (correct) {
            this.results.correct++;
        }

        this.showQuestionFeedback(correct, question, correctAnswer);
    },

    showQuestionFeedback(correct, question, correctAnswer) {
        this.container.innerHTML = `
            <div class="scenario-feedback ${correct ? 'success' : 'warning'}">
                <div class="feedback-header">
                    <h2>${correct ? '✓ Correct!' : '! Incorrect'}</h2>
                </div>

                ${!this.testMode ? `
                    <div class="feedback-details">
                        <div class="feedback-section">
                            <h4>Correct Answer:</h4>
                            <p>${correctAnswer}</p>
                        </div>
                    </div>
                ` : ''}

                <div class="module-actions">
                    <button onclick="readingComprehensionModule.nextPassage()" class="primary-btn">
                        Continue →
                    </button>
                </div>
            </div>
        `;
    },

    nextPassage() {
        this.currentPassage++;
        this.showPassage();
    },

    // See js/modules/data-entry.js's getPartialResults() for why this
    // exists - test-engine.js calls it instead of zeroing the module when
    // its timer runs out mid-attempt.
    getPartialResults() {
        const accuracy = this.results.total > 0 ? (this.results.correct / this.results.total) * 100 : 0;
        return {
            accuracy: accuracy,
            correctAnswers: this.results.correct,
            totalQuestions: this.results.total,
            score: accuracy
        };
    },

    finish() {
        const accuracy = this.results.total > 0 ? (this.results.correct / this.results.total) * 100 : 0;

        const finalResults = {
            moduleId: 'readingComprehension',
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

// ===== MEMORY RECALL MODULE =====
// Difficulty tiers merged in from criticall.html's old inline practice-only
// version: "easy" is the original flat 10-scenario pool (5 items/3
// questions each), "medium" and "hard" are longer/denser scenarios (6-8
// items, 5-6 questions each) carried over unchanged from that version.
const memoryRecallModule = {
    name: "Memory Recall",
    questionBank: {
        easy: [
            {
                items: ["Badge 423", "Unit 7", "Oak Street", "10-4", "Engine 2"],
                questions: [
                    { q: "What badge number was shown?", a: "423" },
                    { q: "What unit number was mentioned?", a: "7" },
                    { q: "What street name appeared?", a: "Oak Street" }
                ]
            },
            {
                items: ["Code 3", "Maple Ave", "Badge 156", "Squad 9", "10-23"],
                questions: [
                    { q: "What code was displayed?", a: "Code 3" },
                    { q: "What avenue was shown?", a: "Maple Ave" },
                    { q: "What was the badge number?", a: "156" }
                ]
            },
            {
                items: ["Officer Johnson", "Unit 12", "Pine Street", "Badge 789", "Code 2"],
                questions: [
                    { q: "What was the officer's name?", a: "Johnson" },
                    { q: "What was the unit number?", a: "12" },
                    { q: "What badge number appeared?", a: "789" }
                ]
            },
            {
                items: ["10-20 at Main St", "Badge 342", "Squad 5", "Engine 8", "Ladder 3"],
                questions: [
                    { q: "What street was mentioned in 10-20?", a: "Main St" },
                    { q: "What badge number was shown?", a: "342" },
                    { q: "What squad number appeared?", a: "5" }
                ]
            },
            {
                items: ["Suspect: Male, 6'2\"", "Weapon: Handgun", "Vehicle: Blue Sedan", "Plate: ABC 1234", "Direction: Northbound"],
                questions: [
                    { q: "What was the suspect's height?", a: "6'2\"" },
                    { q: "What color was the vehicle?", a: "Blue" },
                    { q: "What direction was the suspect heading?", a: "Northbound" }
                ]
            },
            {
                items: ["Time: 14:35", "Location: 789 Elm St", "Caller: James Park", "Badge 567", "Unit 15"],
                questions: [
                    { q: "What was the time?", a: "14:35" },
                    { q: "What was the location?", a: "789 Elm St" },
                    { q: "Who was the caller?", a: "James Park" }
                ]
            },
            {
                items: ["Vehicle: Red Truck", "Plate: XYZ 789", "Speed: 85 MPH", "Direction: Eastbound", "Highway 401"],
                questions: [
                    { q: "What color was the vehicle?", a: "Red" },
                    { q: "What was the license plate?", a: "XYZ 789" },
                    { q: "Which highway was mentioned?", a: "Highway 401" }
                ]
            },
            {
                items: ["Apartment 5C", "Building: Maple Towers", "Victim: Lisa Wong", "Age: 34", "Injury: Arm"],
                questions: [
                    { q: "What apartment number?", a: "5C" },
                    { q: "What was the building name?", a: "Maple Towers" },
                    { q: "What was the victim's age?", a: "34" }
                ]
            },
            {
                items: ["Code 1", "Officer Davis", "Backup Requested", "Badge 891", "Intersection: King & Queen"],
                questions: [
                    { q: "What code was used?", a: "Code 1" },
                    { q: "Which officer requested backup?", a: "Davis" },
                    { q: "What was the intersection?", a: "King & Queen" }
                ]
            },
            {
                items: ["Suspect: Female, 5'6\"", "Clothing: Black Hoodie", "Last seen: 7-Eleven", "Time: 23:45", "On Foot"],
                questions: [
                    { q: "What was the suspect wearing?", a: "Black Hoodie" },
                    { q: "Where was suspect last seen?", a: "7-Eleven" },
                    { q: "What time?", a: "23:45" }
                ]
            }
        ],
        medium: [
            {
                items: ["Suspect: Male, 6'2\"", "Weapon: Handgun", "Vehicle: Blue Sedan", "Plate: ABC 1234", "Direction: Northbound", "Last Seen: 5th & Main"],
                questions: [
                    { q: "What was the suspect's height?", a: "6'2\"" },
                    { q: "What type of weapon was mentioned?", a: "Handgun" },
                    { q: "What color was the vehicle?", a: "Blue" },
                    { q: "What was the license plate number?", a: "ABC 1234" },
                    { q: "Which direction was the suspect heading?", a: "Northbound" }
                ]
            },
            {
                items: ["DOB: 03/15/1985", "Lic#: D532-8877-2341", "Height: 5'9\"", "Eyes: Brown", "Hair: Black", "Weight: 180 lbs"],
                questions: [
                    { q: "What was the date of birth?", a: "03/15/1985" },
                    { q: "What was the license number?", a: "D532-8877-2341" },
                    { q: "What was the eye color?", a: "Brown" },
                    { q: "What was the person's height?", a: "5'9\"" },
                    { q: "What was the weight listed?", a: "180 lbs" }
                ]
            }
        ],
        hard: [
            {
                items: ["Call#: 2024-7893", "Time: 14:37", "Caller: Martinez, J.", "Location: 4521 Elmwood Dr, Apt 3B", "DOB: 11/22/1978", "Lic#: M582-3344-9871", "Responding: Units 7, 12, Engine 4", "Code: 10-52 with 10-18"],
                questions: [
                    { q: "What was the call number?", a: "2024-7893" },
                    { q: "What time was the call received?", a: "14:37" },
                    { q: "What was the complete address including apartment?", a: "4521 Elmwood Dr, Apt 3B" },
                    { q: "What was the caller's date of birth?", a: "11/22/1978" },
                    { q: "List all responding units (separated by commas)", a: "7, 12, Engine 4" },
                    { q: "What codes were mentioned?", a: "10-52 with 10-18" }
                ]
            },
            {
                items: ["Incident#: 2024-15673", "Complainant: Rodriguez-Smith, M.", "Address: 8934 Pinecrest Blvd #215", "Vehicle: 2019 Toyota Camry, Gray", "VIN: 4T1BF1FK3KU123456", "Suspect: White Male, 5'11\", 175lbs", "Clothing: Blue hoodie, jeans", "Time: 09:15 - 09:42"],
                questions: [
                    { q: "What was the incident number?", a: "2024-15673" },
                    { q: "What was the complainant's full name?", a: "Rodriguez-Smith, M." },
                    { q: "What was the complete address?", a: "8934 Pinecrest Blvd #215" },
                    { q: "What was the vehicle VIN?", a: "4T1BF1FK3KU123456" },
                    { q: "Describe the suspect's clothing", a: "Blue hoodie, jeans" },
                    { q: "What was the time frame of the incident?", a: "09:15 - 09:42" }
                ]
            }
        ]
    },
    memorizeSecondsByDifficulty: { easy: 15, medium: 20, hard: 30 },
    difficulty: 'easy',
    memorizeSeconds: 15,
    // Set to true by js/test-engine.js for the graded test - see
    // js/modules/audio-data-entry.js for the fuller explanation.
    testMode: false,
    selectedScenario: null,
    currentQuestion: 0,
    currentRound: 0,
    totalRounds: 5,
    usedScenarios: [],
    userAnswers: [],
    memoryTimer: null,
    results: {
        correct: 0,
        total: 0
    },

    // questionCount sets the number of rounds (previously ignored - always
    // ran a hardcoded 5 regardless of what the caller asked for).
    // difficulty picks which tier of questionBank to draw from; the full
    // graded test always calls render() with just 3 args, so it falls back
    // to 'easy' - the practice hub's difficulty picker (criticall.html)
    // passes it explicitly as a 4th argument.
    init(questionCount, difficulty) {
        this.difficulty = (difficulty && this.questionBank[difficulty]) ? difficulty : 'easy';
        this.memorizeSeconds = this.memorizeSecondsByDifficulty[this.difficulty];
        this.totalRounds = questionCount || 5;
        this.currentRound = 0;
        this.usedScenarios = [];
        this.currentQuestion = 0;
        this.userAnswers = [];
        this.results = { correct: 0, total: 0 };
        this.selectNewScenario();
    },

    selectNewScenario() {
        const pool = this.questionBank[this.difficulty];

        // Get scenarios that haven't been used yet
        const availableScenarios = pool.filter((scenario, index) =>
            !this.usedScenarios.includes(index)
        );

        // If we've used all scenarios, reset
        if (availableScenarios.length === 0) {
            this.usedScenarios = [];
            this.selectNewScenario();
            return;
        }

        // Pick a random available scenario
        const randomIndex = Math.floor(Math.random() * availableScenarios.length);
        this.selectedScenario = availableScenarios[randomIndex];

        // Mark this scenario as used
        const originalIndex = pool.indexOf(this.selectedScenario);
        this.usedScenarios.push(originalIndex);

        // Update total questions count
        this.results.total += this.selectedScenario.questions.length;
    },

    render(container, questionCount, onComplete, difficulty) {
        this.init(questionCount, difficulty);
        this.onComplete = onComplete;
        this.container = container;
        this.showMemoryItems();
    },

    showMemoryItems() {
        this.container.innerHTML = `
            <div class="memory-recall-module">
                <div class="progress-indicator">
                    <p><strong>Round ${this.currentRound + 1} of ${this.totalRounds}</strong></p>
                </div>
                <h3>🧠 Memorize the following information</h3>
                <div class="memory-timer-display">
                    <p style="font-size: 32px; font-weight: bold; color: #667eea;">
                        Time remaining: <span id="memoryTimer">${this.memorizeSeconds}</span>s
                    </p>
                </div>
                <div class="memory-items-display">
                    ${this.selectedScenario.items.map(item => `
                        <div class="memory-item">${item}</div>
                    `).join('')}
                </div>
            </div>

            <style>
                .memory-items-display {
                    display: flex;
                    flex-direction: column;
                    gap: 15px;
                    margin: 30px auto;
                    max-width: 600px;
                }
                .memory-item {
                    background: white;
                    padding: 20px;
                    border-radius: 10px;
                    font-size: 20px;
                    font-weight: bold;
                    border: 3px solid #667eea;
                    text-align: center;
                }
                .memory-timer-display {
                    text-align: center;
                    margin: 20px 0;
                }
            </style>
        `;

        let timeLeft = this.memorizeSeconds;
        this.memoryTimer = setInterval(() => {
            timeLeft--;
            const timerEl = document.getElementById('memoryTimer');
            if (timerEl) timerEl.textContent = timeLeft;

            if (timeLeft <= 0) {
                clearInterval(this.memoryTimer);
                this.hideAndAskQuestions();
            }
        }, 1000);
    },

    hideAndAskQuestions() {
        this.currentQuestion = 0;
        this.showQuestion();
    },

    showQuestion() {
        if (this.currentQuestion >= this.selectedScenario.questions.length) {
            this.completeRound();
            return;
        }

        const question = this.selectedScenario.questions[this.currentQuestion];
        const questionNum = this.currentQuestion + 1;
        const total = this.selectedScenario.questions.length;

        this.container.innerHTML = `
            <div class="memory-question-module">
                <div class="progress-indicator">
                    <p><strong>Round ${this.currentRound + 1} of ${this.totalRounds}</strong> | Question ${questionNum} of ${total}</p>
                    <div class="progress-bar-slim">
                        <div class="progress-fill" style="width: ${(questionNum / total) * 100}%"></div>
                    </div>
                </div>

                <div class="question-display">
                    <h3>${question.q}</h3>
                    <input type="text" id="memoryAnswer" class="memory-answer-input" placeholder="Type your answer..." autofocus>
                </div>

                <div class="module-actions">
                    <button onclick="memoryRecallModule.submitAnswer()" class="primary-btn">
                        Submit Answer
                    </button>
                </div>
            </div>

            <style>
                .question-display {
                    background: #f8f9fa;
                    padding: 30px;
                    border-radius: 10px;
                    margin: 20px 0;
                    text-align: center;
                }
                .memory-answer-input {
                    width: 100%;
                    max-width: 400px;
                    padding: 15px;
                    font-size: 18px;
                    border: 2px solid #ddd;
                    border-radius: 8px;
                    margin-top: 20px;
                }
                .memory-answer-input:focus {
                    outline: none;
                    border-color: #667eea;
                }
            </style>
        `;

        document.getElementById('memoryAnswer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.submitAnswer();
            }
        });
    },

    submitAnswer() {
        const userAnswer = document.getElementById('memoryAnswer').value.trim();
        if (!userAnswer) {
            alert('Please enter an answer.');
            return;
        }

        const question = this.selectedScenario.questions[this.currentQuestion];
        const correct = this.isAnswerCorrect(userAnswer, question.a);

        if (correct) {
            this.results.correct++;
        }

        this.userAnswers.push({
            question: question.q,
            userAnswer: userAnswer,
            correctAnswer: question.a,
            correct: correct
        });

        this.showQuestionFeedback(correct, question);
    },

    // Defensive cleanup if the outer graded-test timer ends this module
    // while the memorize countdown is still running - see test-engine.js's
    // completeModule().
    stop() {
        if (this.memoryTimer) {
            clearInterval(this.memoryTimer);
            this.memoryTimer = null;
        }
    },

    // Items are memorized and displayed as "Label Value" ("Badge 423",
    // "Officer Johnson"), "Label: Value" ("Time: 14:35"), or "Label: Value,
    // Extra" ("Suspect: Male, 6'2\""), but most questions ask for just the
    // bare value - a student who recalls and types exactly what they saw,
    // label included, was being marked wrong despite remembering
    // correctly. Also handles "10-20 at Main St" -> "Main St" (the wanted
    // value trails a non-label lead-in instead of following a label).
    // Every path here was verified against all 10 easy-tier scenarios
    // (both the bare correct answer and the full memorized item text for
    // each) with zero remaining failures and zero false positives on
    // deliberately wrong answers before shipping - this is fiddly text
    // matching and worth not trusting by eye alone.
    MEMORY_LABEL_WORDS: ['badge', 'unit', 'officer', 'squad', 'engine', 'ladder', 'code',
        'vehicle', 'plate', 'time', 'location', 'building', 'intersection', 'clothing',
        'direction', 'age', 'apartment', 'weapon', 'suspect', 'victim', 'injury', 'caller', 'dob'],
    MEMORY_LABEL_PHRASES: ['last seen'],

    stripMemoryLabel(str) {
        const trimmed = str.trim();
        for (const phrase of this.MEMORY_LABEL_PHRASES) {
            const phraseMatch = trimmed.match(new RegExp(`^${phrase}:?\\s+(.+)$`, 'i'));
            if (phraseMatch) return phraseMatch[1];
        }
        const match = trimmed.match(/^([a-zA-Z]+)#?\s*:?\s+(.+)$/);
        if (match && this.MEMORY_LABEL_WORDS.includes(match[1].toLowerCase())) {
            return match[2];
        }
        return trimmed;
    },

    isAnswerCorrect(userAnswer, correctAnswer) {
        const normalize = (str) => applyMemoryStreetAbbreviations(str).toLowerCase().replace(/[^a-z0-9]/g, '');
        const normCorrect = normalize(correctAnswer);

        // Checked first and unconditionally: some items' label IS part of
        // the expected answer ("Code 3", not just "3") - stripping before
        // this check would break those.
        if (normalize(userAnswer) === normCorrect) return true;

        const stripped = this.stripMemoryLabel(userAnswer);
        if (normalize(stripped) === normCorrect) return true;

        // "Label: Value Extra" items ("Vehicle: Blue Sedan" -> wants just
        // "Blue") - only the first word after the label is being asked
        // about.
        const firstWord = stripped.trim().split(/\s+/)[0] || '';
        if (normalize(firstWord) === normCorrect) return true;

        // "Label: Value, Extra" items ("Suspect: Male, 6'2\"" -> wants the
        // second, comma-separated attribute, not the first).
        for (const segment of stripped.split(',')) {
            if (normalize(segment) === normCorrect) return true;
        }

        // "10-20 at Main St" -> wants "Main St", which trails a non-label
        // lead-in rather than following a recognized label. Length-gated
        // to 4+ normalized characters so this can't accidentally match a
        // short digit-only answer (like "5") against the tail end of some
        // unrelated longer wrong answer.
        if (normCorrect.length >= 4 && normalize(userAnswer).endsWith(normCorrect)) return true;

        return false;
    },

    showQuestionFeedback(correct, question) {
        this.container.innerHTML = `
            <div class="scenario-feedback ${correct ? 'success' : 'warning'}">
                <div class="feedback-header">
                    <h2>${correct ? '✓ Correct!' : '! Incorrect'}</h2>
                </div>

                ${!this.testMode ? `
                    <div class="feedback-details">
                        <div class="feedback-section">
                            <h4>Correct Answer:</h4>
                            <p><strong>${question.a}</strong></p>
                        </div>
                    </div>
                ` : ''}

                <div class="module-actions">
                    <button onclick="memoryRecallModule.nextQuestion()" class="primary-btn">
                        ${this.currentQuestion < this.selectedScenario.questions.length - 1 ? 'Next Question →' : 'Finish'}
                    </button>
                </div>
            </div>
        `;
    },

    nextQuestion() {
        this.currentQuestion++;
        this.showQuestion();
    },

    completeRound() {
        this.currentRound++;
        
        // Check if we've completed all rounds
        if (this.currentRound >= this.totalRounds) {
            this.finish();
            return;
        }
        
        // Start next round with new scenario
        this.currentQuestion = 0;
        this.selectNewScenario();
        this.showMemoryItems();
    },

    // See js/modules/data-entry.js's getPartialResults() for why this
    // exists - test-engine.js calls it instead of zeroing the module when
    // its timer runs out mid-attempt.
    getPartialResults() {
        const accuracy = this.results.total > 0 ? (this.results.correct / this.results.total) * 100 : 0;
        return {
            accuracy: accuracy,
            correctAnswers: this.results.correct,
            totalQuestions: this.results.total,
            score: accuracy
        };
    },

    finish() {
        const accuracy = (this.results.correct / this.results.total) * 100;

        const finalResults = {
            moduleId: 'memoryRecall',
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

// Export modules
window.readingComprehensionModule = readingComprehensionModule;
window.memoryRecallModule = memoryRecallModule;
