// MULTITASKING MODULE - Realistic Dispatcher Simulation
// Students manage 4 units and assign them to incoming calls based on priority

const multitaskingModule = {
    name: "Multitasking",
    
    callBank: [
        { text: "Chest pain, difficulty breathing", priority: "high", service: "EMS", points: 10 },
        { text: "Structure fire, flames visible", priority: "high", service: "Fire", points: 10 },
        { text: "Unresponsive person", priority: "high", service: "EMS", points: 10 },
        { text: "Armed robbery in progress", priority: "high", service: "Police", points: 10 },
        { text: "Overdose, not breathing", priority: "high", service: "EMS", points: 10 },
        { text: "Heart attack symptoms", priority: "high", service: "EMS", points: 10 },
        { text: "Gas odor in building", priority: "high", service: "Fire", points: 10 },
        { text: "Power lines down, sparking", priority: "high", service: "Fire", points: 10 },
        { text: "Chemical spill on roadway", priority: "high", service: "Fire", points: 10 },
        { text: "Child fell from playground equipment", priority: "high", service: "EMS", points: 10 },
        
        { text: "Traffic accident, injuries reported", priority: "medium", service: "Police", points: 5 },
        { text: "Domestic disturbance, yelling heard", priority: "medium", service: "Police", points: 5 },
        { text: "Smoke alarm activation", priority: "medium", service: "Fire", points: 5 },
        { text: "Suspicious person near school", priority: "medium", service: "Police", points: 5 },
        { text: "Loud party after midnight", priority: "medium", service: "Police", points: 5 },
        { text: "Water main break", priority: "medium", service: "Utilities", points: 5 },
        { text: "Trespassing on property", priority: "medium", service: "Police", points: 5 },
        { text: "Shoplifting in progress", priority: "medium", service: "Police", points: 5 },
        { text: "Minor vehicle accident", priority: "medium", service: "Police", points: 5 },
        { text: "Alarm activation - business", priority: "medium", service: "Police", points: 5 },
        
        { text: "Noise complaint from neighbor", priority: "low", service: "Police", points: 2 },
        { text: "Lost pet report", priority: "low", service: "Police", points: 2 },
        { text: "Theft report from yesterday", priority: "low", service: "Police", points: 2 },
        { text: "Vehicle blocking driveway", priority: "low", service: "Police", points: 2 },
        { text: "Parking violation", priority: "low", service: "Police", points: 2 },
        { text: "Request for police report", priority: "low", service: "Police", points: 2 },
        { text: "Barking dog complaint", priority: "low", service: "Animal Control", points: 2 },
        { text: "Found property report", priority: "low", service: "Police", points: 2 },
        { text: "Street light out", priority: "low", service: "Utilities", points: 2 },
        { text: "Request for patrol check", priority: "low", service: "Police", points: 2 }
    ],
    
    state: null,
    container: null,
    onComplete: null,
    gameInterval: null,
    mathQuestionInterval: null,
    // Set to true by js/test-engine.js for the graded test - see render()
    // below and js/modules/audio-data-entry.js for the fuller explanation
    // of this flag elsewhere in the codebase.
    testMode: false,

    // questionCount is intentionally unused: real CritiCall multitasking is
    // a fixed-duration live simulation (simultaneous interrupts while
    // working a queue), not a fixed-question-count module like the rest of
    // the test. The simulation always runs the full 10 minutes set in
    // startSimulation() below; the test engine's own per-module timeLimit
    // (js/test-engine.js config.modules) is set slightly longer than that
    // as a safety margin, not a second independent duration to keep in sync.
    render(container, questionCount, onComplete) {
        this.container = container;
        this.onComplete = onComplete;

        // test-engine.js's outer per-module timer (610s) starts the instant
        // it decides to load this module - BEFORE render() is even called -
        // while the module's own 10-minute clock doesn't start until
        // startSimulation() runs. Every other graded module goes straight
        // into its first question; this one used to show its own
        // instructions screen first regardless, so however long a student
        // spent reading it (the test engine's own intro screen, with its
        // own "Begin Module" button, already covered this) came straight
        // out of the 10-second margin between the two clocks. On the graded
        // test, skip straight to the simulation; practice still gets the
        // instructions screen since there's no outer timer to race there.
        if (this.testMode) {
            this.startSimulation();
        } else {
            this.showInstructions();
        }
    },
    
    showInstructions() {
        this.container.innerHTML = `
            <div style="text-align: center; padding: 40px;">
                <h2>🎮 Realistic Dispatch Simulation</h2>
                <div style="background: #fff3cd; padding: 20px; border-radius: 10px; margin: 20px auto; max-width: 700px; text-align: left;">
                    <h3>Instructions:</h3>
                    <ol style="padding-left: 20px; line-height: 1.8;">
                        <li><strong>You manage 4 units</strong> responding to emergency calls</li>
                        <li><strong>Click a unit, then click a call</strong> to assign them</li>
                        <li><strong>Units take 20 seconds</strong> to handle each call</li>
                        <li><strong>Calls keep arriving whether or not you have anyone free</strong> — and they arrive faster as the shift goes on. Expect to be outnumbered later.</li>
                        <li><strong>Priority matters!</strong>
                            <ul style="margin-top: 5px;">
                                <li><span style="background: #dc3545; color: white; padding: 2px 8px; border-radius: 3px;">HIGH</span> = Life-threatening (10 pts) — <strong>lost after 40s</strong></li>
                                <li><span style="background: #ffc107; color: black; padding: 2px 8px; border-radius: 3px;">MEDIUM</span> = Urgent (5 pts) — lost after 80s</li>
                                <li><span style="background: #28a745; color: white; padding: 2px 8px; border-radius: 3px;">LOW</span> = Routine (2 pts) — lost after 120s</li>
                            </ul>
                        </li>
                        <li><strong>Calls are NOT labeled HIGH/MEDIUM/LOW on the board</strong> — that's the whole point. You have to read what's actually happening and judge it yourself, the same way a real call wouldn't come with a severity tag attached.</li>
                        <li><strong>A call left too long is gone</strong> — it drops off the board and costs you points. You cannot get it back.</li>
                        <li><strong>Supervisor interrupts</strong> will appear above the board with a <strong>15-second deadline</strong>. The board keeps running while you answer — miss the deadline and it scores zero.</li>
                        <li><strong>Simulation runs for 10 minutes</strong></li>
                    </ol>
                    <div style="background: #d1ecf1; padding: 10px; border-radius: 5px; margin-top: 15px; border-left: 4px solid #0c5460;">
                        <strong>⚠️ The real skill:</strong> when you can't get to everything, decide what waits. Letting a HIGH priority call expire hurts far more than letting a LOW one wait.
                    </div>
                </div>
                <button onclick="multitaskingModule.startSimulation()" class="primary-btn">
                    Start 10-Minute Simulation
                </button>
            </div>
        `;
    },
    
    startSimulation() {
        this.aborted = false;

        // Initialize game state
        this.state = {
            units: [
                { id: 1, name: "Unit 101", status: "available", assignedCall: null, timeRemaining: 0 },
                { id: 2, name: "Unit 102", status: "available", assignedCall: null, timeRemaining: 0 },
                { id: 3, name: "Unit 103", status: "available", assignedCall: null, timeRemaining: 0 },
                { id: 4, name: "Unit 104", status: "available", assignedCall: null, timeRemaining: 0 }
            ],
            callQueue: [],
            selectedUnit: null,
            score: 0,
            callsCompleted: 0,
            startTime: Date.now(),
            timeElapsed: 0,
            totalTime: 600, // 10 minutes = 600 seconds
            callCounter: 1,
            mathQuestionActive: false,
            mathQuestion: null,
            mathCorrect: 0,
            mathTotal: 0,
            mathDeadline: 0,
            missedInterrupts: 0,
            maxPossiblePoints: 0,
            nextCallIn: 0,
            callsAbandoned: 0,
            abandonedLog: []
        };

        // Start with fewer than the unit count so the opening seconds are
        // survivable - the pressure comes from the arrival timer below, not
        // from dumping a backlog on the student immediately.
        for (let i = 0; i < 3; i++) {
            this.addNewCall();
        }
        this.state.nextCallIn = this.currentArrivalInterval();

        // Start the main game loop (updates every second)
        this.gameInterval = setInterval(() => this.updateGame(), 1000);

        this.scheduleMathQuestion();

        this.renderUI();
    },

    // Calls used to arrive ONLY when a unit finished one, which locked the
    // arrival rate to the completion rate: the queue just oscillated between
    // 2 and 6, capacity always matched demand, and there was never a moment
    // where you had to decide what waits. Arrivals are now on their own
    // clock and tighten as the shift goes on. Four units handling a call
    // every 20s means max throughput is one call per 5s, so once the
    // interval drops under that the backlog is unavoidable and triage
    // becomes the actual skill being tested.
    // Tuned so total arrivals (~121 over the 10 minutes) land just about at
    // what 4 units can physically clear (120), with the arrival rate passing
    // unit throughput around the 7-minute mark. Net effect: excellent triage
    // can just keep up, anything less builds a backlog you can't recover
    // from - without making a passing score unreachable.
    currentArrivalInterval() {
        const progress = this.state.timeElapsed / this.state.totalTime;
        return Math.max(3, Math.round(8 - progress * 5)); // ~8s early -> ~3s late
    },

    // How long a call will sit before the caller gives up / the incident
    // escalates past the point this student could have helped.
    abandonThreshold(priority) {
        if (priority === 'high') return 40;
        if (priority === 'medium') return 80;
        return 120;
    },

    updateGame() {
        this.state.timeElapsed++;

        // Check if time is up
        if (this.state.timeElapsed >= this.state.totalTime) {
            this.endSimulation();
            return;
        }

        // Update units
        this.state.units.forEach(unit => {
            if (unit.status === "busy") {
                unit.timeRemaining--;
                if (unit.timeRemaining <= 0) {
                    // Unit finished the call
                    this.state.callsCompleted++;
                    unit.status = "available";
                    unit.assignedCall = null;
                }
            }
        });

        // New calls arrive on their own schedule, whether or not anyone is
        // free to take them.
        this.state.nextCallIn--;
        if (this.state.nextCallIn <= 0) {
            this.addNewCall();
            this.state.nextCallIn = this.currentArrivalInterval();
        }

        // Age the queue, and drop calls that waited too long. Losing the
        // call outright (rather than silently docking a few points while it
        // sits there forever) is what makes a bad shift actually fail.
        const stillWaiting = [];
        this.state.callQueue.forEach(call => {
            call.waitTime++;

            if (call.waitTime >= this.abandonThreshold(call.priority)) {
                this.state.callsAbandoned++;
                this.state.score -= (call.priority === 'high' ? 15 : call.priority === 'medium' ? 6 : 2);
                this.state.abandonedLog.push({ text: call.text, priority: call.priority });
            } else {
                stillWaiting.push(call);
            }
        });
        this.state.callQueue = stillWaiting;

        // Interrupts have a hard response deadline, same as the real test -
        // run out of time and it scores zero, no partial credit.
        if (this.state.mathQuestionActive) {
            this.state.mathDeadline--;
            if (this.state.mathDeadline <= 0) {
                this.expireMathQuestion();
            }
        }

        this.renderUI();
    },
    
    addNewCall() {
        // Pick a random call from the bank
        const template = this.callBank[Math.floor(Math.random() * this.callBank.length)];
        const newCall = {
            id: this.state.callCounter++,
            text: template.text,
            priority: template.priority,
            service: template.service,
            points: template.points,
            waitTime: 0,
            penalized: false
        };
        this.state.callQueue.push(newCall);

        // Track the best score achievable for this exact mix of calls (base
        // points, plus the fast-response bonus where it's achievable) as
        // the denominator for the final percentage - a flat "10 points per
        // call" average was unfair to anyone who happened to get mostly
        // medium/low priority calls, which are worth fewer points.
        this.state.maxPossiblePoints += newCall.points + (newCall.priority === 'high' ? 5 : 0);
    },
    
    // Was every 30-60s, which is far too sparse to create any real competing
    // demand on your attention - in a short session you'd see one interrupt
    // and nothing else. Real CritiCall fires these continuously.
    scheduleMathQuestion() {
        const delay = (15 + Math.random() * 12) * 1000; // ~15-27s

        this.mathTimeout = setTimeout(() => {
            if (!this.state || this.state.timeElapsed >= this.state.totalTime) return;

            if (!this.state.mathQuestionActive) {
                this.showMathQuestion();
            }
            this.scheduleMathQuestion();
        }, delay);
    },

    MATH_DEADLINE_SECONDS: 15,

    showMathQuestion() {
        this.state.mathQuestionActive = true;

        // Generate simple addition problem
        const num1 = Math.floor(Math.random() * 50) + 10;
        const num2 = Math.floor(Math.random() * 50) + 10;
        const correctAnswer = num1 + num2;

        this.state.mathQuestion = {
            question: `${num1} + ${num2} = ?`,
            answer: correctAnswer
        };

        this.state.mathTotal++;
        this.state.mathDeadline = this.MATH_DEADLINE_SECONDS;
        // Count the interrupt in the denominator rather than treating a
        // correct answer as free bonus points on top. Otherwise strong
        // interrupt performance papers over dispatch mistakes and everyone
        // decent pins at 100%, which tells you nothing.
        this.state.maxPossiblePoints += 3;
        this.renderUI();
    },

    answerMathQuestion() {
        if (!this.state.mathQuestionActive) return;

        const input = document.getElementById('mathAnswer');
        const userAnswer = parseInt(input ? input.value : '', 10);

        if (userAnswer === this.state.mathQuestion.answer) {
            this.state.mathCorrect++;
            this.state.score += 3; // Bonus for correct answer
        } else {
            this.state.score -= 2; // Penalty for wrong answer
        }

        this.state.mathQuestionActive = false;
        this.state.mathQuestion = null;
        this.state.mathDeadline = 0;
        this.renderUI();
    },

    expireMathQuestion() {
        this.state.mathQuestionActive = false;
        this.state.mathQuestion = null;
        this.state.mathDeadline = 0;
        this.state.missedInterrupts++;
        this.state.score -= 3;
        this.renderUI();
    },
    
    renderUI() {
        // The interrupt used to be a fullscreen modal that replaced this
        // whole view, which made the module sequential (dispatch, stop, do
        // math, resume) instead of simultaneous. It's an inline panel now,
        // so the queue stays visible and keeps aging while you answer -
        // that competing demand is the entire point of the module. The
        // board re-renders every second underneath the panel, so carry the
        // partially-typed answer across the re-render.
        const liveInput = document.getElementById('mathAnswer');
        const preservedAnswer = liveInput ? liveInput.value : '';

        const timeRemaining = this.state.totalTime - this.state.timeElapsed;
        const minutes = Math.floor(timeRemaining / 60);
        const seconds = timeRemaining % 60;
        
        // Deliberately NOT sorted by priority, and nothing below labels a
        // call's priority tier or point value. Pre-sorting the queue (the
        // original behaviour) or tagging each card "HIGH/MEDIUM/LOW" does
        // the actual judgment call for the student - all that's left is
        // clicking top-to-bottom. Real dispatch doesn't hand you a severity
        // label; you read what's happening and decide. Calls display in the
        // order they arrived, and severity has to be read off call.text /
        // call.service the same way a real caller's words would tell you.
        const displayCalls = this.state.callQueue;

        this.container.innerHTML = `
            <div class="multitasking-game">
                <div class="game-header">
                    <div class="stats">
                        <div class="stat-box">
                            <span class="stat-label">Time Remaining:</span>
                            <span class="stat-value" style="font-size: 24px; color: ${minutes < 2 ? '#dc3545' : '#2c3e50'};">
                                ${minutes}:${seconds.toString().padStart(2, '0')}
                            </span>
                        </div>
                        <div class="stat-box">
                            <span class="stat-label">Score:</span>
                            <span class="stat-value" style="color: #28a745;">${this.state.score}</span>
                        </div>
                        <div class="stat-box">
                            <span class="stat-label">Calls Completed:</span>
                            <span class="stat-value">${this.state.callsCompleted}</span>
                        </div>
                        <div class="stat-box">
                            <span class="stat-label">Interrupts:</span>
                            <span class="stat-value">${this.state.mathCorrect}/${this.state.mathTotal}</span>
                        </div>
                        <div class="stat-box">
                            <span class="stat-label">Calls Lost:</span>
                            <span class="stat-value" style="color: ${this.state.callsAbandoned > 0 ? '#dc3545' : '#2c3e50'};">${this.state.callsAbandoned}</span>
                        </div>
                    </div>
                </div>

                ${this.buildInterruptPanelHTML()}

                <div class="game-layout">
                    <div class="units-panel">
                        <h3>👮 Available Units</h3>
                        ${this.state.units.map(unit => `
                            <div class="unit-card ${unit.status} ${this.state.selectedUnit === unit.id ? 'selected' : ''}"
                                 onclick="multitaskingModule.selectUnit(${unit.id})">
                                <div class="unit-name">${unit.name}</div>
                                <div class="unit-status">
                                    ${unit.status === 'available' 
                                        ? '<span style="color: #28a745;">● Available</span>'
                                        : `<span style="color: #dc3545;">● Busy (${unit.timeRemaining}s)</span>`
                                    }
                                </div>
                                ${unit.assignedCall 
                                    ? `<div class="unit-call">${unit.assignedCall.text}</div>`
                                    : ''
                                }
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="calls-panel">
                        <h3>📞 Incoming Calls (${this.state.callQueue.length})</h3>
                        <div class="instruction-text">
                            ${this.state.selectedUnit 
                                ? '👈 Click a call to assign to selected unit'
                                : '👈 Select an available unit first'
                            }
                        </div>
                        ${displayCalls.map(call => `
                            <div class="call-card ${this.state.selectedUnit ? 'clickable' : ''}"
                                 onclick="multitaskingModule.assignCall(${call.id})">
                                <div class="call-priority">
                                    <span class="call-service">${call.service}</span>
                                </div>
                                <div class="call-text">${call.text}</div>
                                <div class="call-footer">
                                    <span class="call-wait">waiting ${call.waitTime}s</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
            
            <style>
                .multitasking-game {
                    padding: 20px;
                }
                .game-header {
                    background: #f8f9fa;
                    padding: 20px;
                    border-radius: 10px;
                    margin-bottom: 20px;
                }
                .stats {
                    display: flex;
                    justify-content: space-around;
                    flex-wrap: wrap;
                    gap: 15px;
                }
                .stat-box {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }
                .stat-label {
                    font-size: 12px;
                    color: #6c757d;
                    text-transform: uppercase;
                }
                .stat-value {
                    font-size: 28px;
                    font-weight: bold;
                    color: #2c3e50;
                }
                .game-layout {
                    display: grid;
                    grid-template-columns: 1fr 2fr;
                    gap: 20px;
                }
                .units-panel, .calls-panel {
                    background: white;
                    padding: 20px;
                    border-radius: 10px;
                    border: 2px solid #e0e0e0;
                }
                .units-panel h3, .calls-panel h3 {
                    margin-top: 0;
                    color: #2c3e50;
                }
                .instruction-text {
                    background: #e7f3ff;
                    padding: 10px;
                    border-radius: 5px;
                    margin-bottom: 15px;
                    text-align: center;
                    font-weight: bold;
                    color: #0066cc;
                }
                .unit-card {
                    background: #f8f9fa;
                    padding: 15px;
                    border-radius: 8px;
                    margin-bottom: 10px;
                    cursor: pointer;
                    border: 2px solid transparent;
                    transition: all 0.2s;
                }
                .unit-card.available {
                    border-color: #28a745;
                }
                .unit-card.busy {
                    background: #fff3cd;
                    border-color: #ffc107;
                }
                .unit-card.selected {
                    border-color: #007bff;
                    box-shadow: 0 0 10px rgba(0,123,255,0.3);
                }
                .unit-card:hover {
                    transform: translateY(-2px);
                }
                .unit-name {
                    font-weight: bold;
                    font-size: 16px;
                    margin-bottom: 5px;
                }
                .unit-status {
                    font-size: 14px;
                }
                .unit-call {
                    margin-top: 8px;
                    padding: 8px;
                    background: white;
                    border-radius: 5px;
                    font-size: 13px;
                    color: #495057;
                }
                .call-card {
                    background: white;
                    border: 2px solid #e0e0e0;
                    border-radius: 8px;
                    padding: 15px;
                    margin-bottom: 10px;
                    transition: all 0.2s;
                }
                .call-card.clickable {
                    cursor: pointer;
                }
                .call-card.clickable:hover {
                    border-color: #007bff;
                    transform: translateY(-2px);
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                }
                .call-card {
                    border-left: 5px solid #6c757d;
                }
                .call-priority {
                    display: flex;
                    justify-content: flex-end;
                    margin-bottom: 8px;
                }
                .call-service {
                    font-size: 12px;
                    font-weight: bold;
                    color: #495057;
                    background: #e9ecef;
                    padding: 2px 8px;
                    border-radius: 4px;
                }
                .call-text {
                    font-size: 15px;
                    margin: 8px 0;
                    color: #2c3e50;
                }
                .call-footer {
                    display: flex;
                    justify-content: flex-end;
                    align-items: center;
                    font-size: 13px;
                    margin-top: 8px;
                }
                .call-wait {
                    color: #6c757d;
                }
                .interrupt-panel {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                    flex-wrap: wrap;
                    background: #fff3cd;
                    border: 3px solid #dc3545;
                    border-radius: 10px;
                    padding: 15px 20px;
                    margin-bottom: 20px;
                }
                .interrupt-question {
                    font-size: 30px;
                    font-weight: bold;
                    color: #2c3e50;
                }
                .interrupt-countdown {
                    font-size: 26px;
                    font-weight: bold;
                    color: #dc3545;
                    margin-left: auto;
                }
            </style>
        `;

        // Re-attach the live interrupt input after the re-render, carrying
        // over whatever was already typed so the per-second board refresh
        // doesn't wipe it mid-answer.
        if (this.state.mathQuestionActive) {
            const input = document.getElementById('mathAnswer');
            if (input) {
                input.value = preservedAnswer;
                input.focus();
                input.addEventListener('input', (e) => {
                    e.target.value = e.target.value.replace(/[^0-9]/g, '');
                });
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') this.answerMathQuestion();
                });
            }
        }
    },

    buildInterruptPanelHTML() {
        if (!this.state.mathQuestionActive || !this.state.mathQuestion) return '';

        return `
            <div class="interrupt-panel">
                <div>
                    <div style="font-size: 13px; font-weight: bold; color: #856404; text-transform: uppercase;">⚡ Supervisor interrupt - answer without stopping dispatch</div>
                    <div class="interrupt-question">${this.state.mathQuestion.question}</div>
                </div>
                <input type="text" id="mathAnswer"
                       style="width: 140px; padding: 12px; font-size: 22px; text-align: center; border: 2px solid #667eea; border-radius: 8px;"
                       placeholder="Answer" inputmode="numeric" pattern="[0-9]*">
                <button onclick="multitaskingModule.answerMathQuestion()"
                        style="background: #667eea; color: white; border: none; padding: 12px 25px; font-size: 16px; border-radius: 8px; cursor: pointer;">
                    Submit
                </button>
                <span class="interrupt-countdown">⏱ ${Math.max(0, this.state.mathDeadline)}s</span>
            </div>
        `;
    },
    
    selectUnit(unitId) {
        const unit = this.state.units.find(o => o.id === unitId);
        if (unit.status === 'available') {
            this.state.selectedUnit = unitId;
            this.renderUI();
        }
    },
    
    assignCall(callId) {
        if (!this.state.selectedUnit) {
            return; // No unit selected
        }
        
        const unit = this.state.units.find(o => o.id === this.state.selectedUnit);
        if (unit.status !== 'available') {
            return; // Unit is busy
        }
        
        const call = this.state.callQueue.find(c => c.id === callId);
        if (!call) {
            return; // Call not found
        }
        
        // Assign the call to the unit
        unit.status = 'busy';
        unit.timeRemaining = 20; // 20 seconds to handle call
        unit.assignedCall = {
            text: call.text,
            priority: call.priority
        };
        
        // Response time is graded, not just handled/not-handled. Previously
        // the only cost of ignoring priority was missing a small bonus, so a
        // student could work the queue in arrival order, never think about
        // triage, and still score well. Now a life-threatening call answered
        // 30 seconds late is worth a fraction of one answered immediately -
        // which is what actually forces the "what waits?" decision.
        let points = call.points;

        if (call.priority === 'high') {
            if (call.waitTime < 15) {
                points += 5;        // prompt - full credit plus bonus (15)
            } else if (call.waitTime < 25) {
                points = 6;         // late
            } else {
                points = 2;         // very late - barely counts
            }
        } else if (call.priority === 'medium' && call.waitTime >= 50) {
            points = 2;             // sat most of its life before dispatch
        }

        this.state.score += points;
        
        // Remove call from queue
        this.state.callQueue = this.state.callQueue.filter(c => c.id !== callId);
        
        // Deselect unit
        this.state.selectedUnit = null;
        
        this.renderUI();
    },
    
    // Called when the student leaves the module mid-simulation (wired up in
    // criticall.html's closeModule). Without it the game loop kept ticking
    // in the background for the rest of the 10 minutes and then reported a
    // score for a session the student had already walked away from - and
    // rendered its results over whatever module they'd opened since.
    stop() {
        if (this.gameInterval) {
            clearInterval(this.gameInterval);
            this.gameInterval = null;
        }
        if (this.mathTimeout) {
            clearTimeout(this.mathTimeout);
            this.mathTimeout = null;
        }
        this.aborted = true;
    },

    // See js/modules/data-entry.js's getPartialResults() for why this
    // exists - test-engine.js calls it instead of zeroing the module when
    // its timer runs out mid-attempt. Same math as endSimulation() below,
    // just without stopping anything (completeModule() calls stop()
    // separately right after this).
    getPartialResults() {
        const mathAccuracy = this.state.mathTotal > 0
            ? (this.state.mathCorrect / this.state.mathTotal) * 100
            : 100;
        const scorePercentage = this.state.maxPossiblePoints > 0
            ? Math.max(0, Math.min(100, (this.state.score / this.state.maxPossiblePoints) * 100))
            : 100;
        const callsResolved = this.state.callsCompleted + this.state.callsAbandoned;

        return {
            accuracy: scorePercentage,
            correctAnswers: this.state.callsCompleted,
            totalQuestions: callsResolved,
            score: scorePercentage,
            rawScore: this.state.score,
            mathAccuracy: mathAccuracy,
            callsAbandoned: this.state.callsAbandoned,
            missedInterrupts: this.state.missedInterrupts,
            interruptsAnswered: `${this.state.mathCorrect}/${this.state.mathTotal}`
        };
    },

    endSimulation() {
        if (this.aborted) return;

        // Stop both timers - the interrupt chain used to keep firing after
        // the simulation was already over.
        clearInterval(this.gameInterval);
        this.gameInterval = null;
        if (this.mathTimeout) {
            clearTimeout(this.mathTimeout);
            this.mathTimeout = null;
        }

        const mathAccuracy = this.state.mathTotal > 0
            ? (this.state.mathCorrect / this.state.mathTotal) * 100
            : 100;

        // Score is points earned vs. the best achievable score for the exact
        // mix of calls this student saw (see addNewCall). Because calls now
        // arrive on their own escalating schedule and are lost outright when
        // they wait too long, a student who triages badly genuinely lands
        // well below passing instead of coasting to a decent number.
        const scorePercentage = this.state.maxPossiblePoints > 0
            ? Math.max(0, Math.min(100, (this.state.score / this.state.maxPossiblePoints) * 100))
            : 100;

        const callsResolved = this.state.callsCompleted + this.state.callsAbandoned;

        const finalResults = {
            moduleId: 'multitasking',
            accuracy: scorePercentage,
            correctAnswers: this.state.callsCompleted,
            totalQuestions: callsResolved,
            score: scorePercentage,
            rawScore: this.state.score,
            mathAccuracy: mathAccuracy,
            callsAbandoned: this.state.callsAbandoned,
            missedInterrupts: this.state.missedInterrupts,
            interruptsAnswered: `${this.state.mathCorrect}/${this.state.mathTotal}`
        };

        if (this.onComplete) {
            this.onComplete(finalResults);
        }
    }
};

// Export
window.multitaskingModule = multitaskingModule;
