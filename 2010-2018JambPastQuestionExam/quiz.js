/* ============================================================
   QuizMaster — Shared Logic
   Reads config from <meta> tags in each year's index.html
   ============================================================

   Required meta tags in each page:
     <meta name="quiz-title"    content="JAMB Biology — 2020">
     <meta name="quiz-subject"  content="Biology">
     <meta name="quiz-year"     content="2020">
     <meta name="quiz-data"     content="questions.json">
     <meta name="students-data" content="../students.json">
============================================================ */

(function () {
    'use strict';

    const LETTERS = ['A', 'B', 'C', 'D', 'E'];

    // ── Read page config from <meta> tags ──────────────────────────────────
    function getMeta(name, fallback = '') {
        const el = document.querySelector(`meta[name="${name}"]`);
        return el ? el.getAttribute('content') : fallback;
    }

    const CONFIG = {
        title:       getMeta('quiz-title',    'QuizMaster'),
        subject:     getMeta('quiz-subject',  'General'),
        year:        getMeta('quiz-year',     ''),
        questionsUrl:getMeta('quiz-data',     'questions.json'),
        studentsUrl: getMeta('students-data', '../students.json'),
    };

    // ── State ──────────────────────────────────────────────────────────────
    let studentsDB  = null;
    let quizData    = null;
    let currentStudent      = null;
    let currentQuestionIndex = 0;
    let userAnswers  = [];
    let startTime    = null;
    let timerInterval= null;

    // ── Helpers ────────────────────────────────────────────────────────────
async function tryFetch(url) {
    try {
        console.log("Trying to fetch:", url);

        const r = await fetch(url);

        console.log("Status:", r.status);

        if (!r.ok) {
            console.log("Failed:", url);
            return null;
        }

        return await r.json();

    } catch (e) {
        console.error("ERROR:", e);
        return null;
    }
}
    function formatTime(s) {
        const m = Math.floor(s / 60);
        return `${m}:${(s % 60).toString().padStart(2, '0')}`;
    }

    function el(id) { return document.getElementById(id); }

    function show(id) { el(id).classList.remove('hidden'); }
    function hide(id) { el(id).classList.add('hidden'); }

    function shake(id) {
        const node = el(id);
        node.classList.add('shake');
        setTimeout(() => node.classList.remove('shake'), 400);
    }

    // ── Build the HTML shell ───────────────────────────────────────────────
    function buildShell() {
        document.title = CONFIG.title;

        document.body.innerHTML = `

        <!-- LIGHTBOX -->
        <div id="lightbox" class="lightbox hidden">
            <div class="lightbox-inner">
                <button class="lightbox-close" id="lightboxClose">✕</button>
                <img id="lightboxImg" src="" alt="Diagram">
                <div class="lightbox-caption" id="lightboxCaption"></div>
            </div>
        </div>

        <div class="page">

            <!-- Masthead -->
            <header class="masthead">
                <div class="masthead-rule">
                    <span class="masthead-ornament">✦ ✦ ✦</span>
                </div>
                <h1>Quiz<em>Master</em></h1>
                <p class="masthead-sub" id="mastheadSub">Loading…</p>
            </header>

            <!-- LOGIN -->
            <div id="loginScreen" class="card">
                <h2 class="section-title">
                    Student Verification
                    <small>Enter your credentials to begin</small>
                </h2>
                <div id="loginError" class="alert error hidden"></div>
                <div class="field">
                    <label for="studentId">Student ID</label>
                    <input type="text" id="studentId" placeholder="e.g. STU2024001" autocomplete="off">
                </div>
                <button class="btn" id="loginBtn">Verify &amp; Begin Examination</button>
            </div>

            <!-- LOADING -->
            <div id="loadingScreen" class="card hidden">
                <div class="loading-state">
                    <div class="spinner"></div>
                    <div class="loading-text" id="loadingText">Verifying credentials…</div>
                </div>
            </div>

            <!-- QUIZ -->
            <div id="quizScreen" class="card hidden">
                <div class="student-badge">
                    <div class="student-avatar" id="studentAvatar">?</div>
                    <div class="student-info-text">
                        <div class="s-name" id="studentName">—</div>
                        <div class="s-id"   id="studentIdDisplay">—</div>
                    </div>
                </div>

                <div class="progress-wrap">
                    <div class="progress-meta">
                        <span class="progress-label" id="questionNumber">Question 1 of —</span>
                        <span class="progress-timer" id="timer">0:00</span>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill" id="progressFill" style="width:0%"></div>
                    </div>
                </div>

                <div id="questionBlock">
                    <div class="q-header">
                        <span class="q-number" id="qNum">Q1</span>
                        <span class="q-divider"></span>
                        <span class="cat-tag"  id="categoryBadge">—</span>
                    </div>
                    <p class="q-text" id="questionText"></p>
                    <div id="diagramArea"></div>
                    <div class="options" id="optionsContainer"></div>
                </div>

                <!-- Answer warning -->
                <div id="answerWarning" class="alert error hidden" style="margin-top:16px;text-align:center;">
                    ⚠️ Please select an answer before continuing.
                </div>

                <div class="btn-group">
                    <button class="btn" id="nextBtn">Next Question →</button>
                </div>
            </div>

            <!-- RESULTS -->
            <div id="resultScreen" class="card hidden">
                <div class="student-badge">
                    <div class="student-avatar" id="resultAvatar">?</div>
                    <div class="student-info-text">
                        <div class="s-name" id="resultStudentName">—</div>
                        <div class="s-id"   id="resultStudentId">—</div>
                    </div>
                </div>

                <div class="result-hero">
                    <div class="result-label">Final Score</div>
                    <div class="score-fraction pop-in">
                        <span id="scoreNum">0</span><span class="denom">/<span id="scoreTotal">0</span></span>
                    </div>
                    <div class="score-pct"     id="scorePct">0%</div>
                    <div class="result-verdict" id="resultMessage">—</div>
                </div>

                <div class="stat-row">
                    <div class="stat-box">
                        <div class="stat-value" id="statCorrect">—</div>
                        <div class="stat-label">Correct</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-value" id="statWrong">—</div>
                        <div class="stat-label">Incorrect</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-value" id="statTime">—</div>
                        <div class="stat-label">Time Taken</div>
                    </div>
                </div>

                <div class="breakdown-title">Performance by Subject</div>
                <div id="categoryScores"></div>

                <div class="btn-group">
                    <button class="btn" id="retakeBtn">Take Quiz Again</button>
                </div>
            </div>

        </div><!-- /page -->
        `;

        // Wire up events after DOM is built
        el('studentId').addEventListener('keydown', e => { if (e.key === 'Enter') login(); });
        el('loginBtn').addEventListener('click', login);
        el('nextBtn').addEventListener('click', nextQuestion);
        el('retakeBtn').addEventListener('click', restartQuiz);
        el('lightboxClose').addEventListener('click', hideLightbox);
        el('lightbox').addEventListener('click', e => { if (e.target === el('lightbox')) hideLightbox(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') hideLightbox(); });
    }

    // ── Init ───────────────────────────────────────────────────────────────
    async function init() {
        buildShell();

        // Set masthead subtitle from meta tags
        const parts = [CONFIG.subject, CONFIG.year].filter(Boolean);
        el('mastheadSub').textContent = parts.length
            ? `JAMB · ${parts.join(' · ')}`
            : 'Knowledge Assessment · Multi-Subject Edition';

        // Pre-load data in background so login feels instant
        studentsDB = await tryFetch(CONFIG.studentsUrl);
        quizData   = await tryFetch(CONFIG.questionsUrl);

        if (!studentsDB) console.warn('students.json not found — add student data.');
        if (!quizData)   console.warn('questions.json not found — add question data.');
    }

    // ── LOGIN ──────────────────────────────────────────────────────────────
    async function login() {
        const input     = el('studentId');
        const studentId = input.value.trim();
        const errDiv    = el('loginError');

        errDiv.classList.add('hidden');

        if (!studentId) {
            errDiv.textContent = 'Please enter your Student ID to continue.';
            errDiv.classList.remove('hidden');
            shake('studentId');
            return;
        }

        hide('loginScreen');
        show('loadingScreen');
        el('loadingText').textContent = 'Verifying credentials…';

        // Ensure data is loaded (in case pre-load hadn't finished)
        if (!studentsDB) studentsDB = await tryFetch(CONFIG.studentsUrl);
        if (!quizData)   quizData   = await tryFetch(CONFIG.questionsUrl);

        if (!studentsDB || !quizData) {
            hide('loadingScreen');
            show('loginScreen');
            errDiv.textContent = 'Could not load quiz data. Please check your setup and try again.';
            errDiv.classList.remove('hidden');
            return;
        }

        const student = studentsDB.students.find(s => s.id === studentId) || null;

        if (!student) {
            hide('loadingScreen');
            show('loginScreen');
            errDiv.textContent = 'Student ID not recognised. Please check and try again.';
            errDiv.classList.remove('hidden');
            input.focus();
            return;
        }

        currentStudent = student;

        setTimeout(() => {
            hide('loadingScreen');
            show('quizScreen');

            const initial = student.name.charAt(0).toUpperCase();
            el('studentAvatar').textContent    = initial;
            el('studentName').textContent      = student.name;
            el('studentIdDisplay').textContent = student.id;

            startQuiz();
        }, 600);
    }

    // ── QUIZ ───────────────────────────────────────────────────────────────
    function startQuiz() {
        currentQuestionIndex = 0;
        userAnswers = [];
        startTime   = Date.now();
        startTimer();
        displayQuestion();
    }

    function startTimer() {
        clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            el('timer').textContent = formatTime(elapsed);
        }, 1000);
    }

    function displayQuestion() {
        const q     = quizData.questions[currentQuestionIndex];
        const total = quizData.questions.length;

        // Progress
        el('progressFill').style.width = `${((currentQuestionIndex + 1) / total) * 100}%`;
        el('questionNumber').textContent = `Question ${currentQuestionIndex + 1} of ${total}`;
        el('qNum').textContent = `Q${currentQuestionIndex + 1}`;

        // Category badge
        const cat   = (q.category || 'General').trim();
        const badge = el('categoryBadge');
        badge.textContent = cat;
        badge.className   = `cat-tag cat-${cat.toLowerCase()}`;

        // Question text
        el('questionText').textContent = q.question;

        // Diagram
        renderDiagram(q);

        // Options
        const container = el('optionsContainer');
        container.innerHTML = '';
        q.options.forEach((opt, i) => {
            const div = document.createElement('div');
            div.className = 'option';
            div.innerHTML = `<span class="option-letter">${LETTERS[i]}</span><span class="option-text">${opt}</span>`;
            div.addEventListener('click', () => selectOption(i));
            container.appendChild(div);
        });

        // Restore previous selection
        if (userAnswers[currentQuestionIndex] !== undefined) {
            container.querySelectorAll('.option')[userAnswers[currentQuestionIndex]].classList.add('selected');
        }

        // Next / Submit button label
        el('nextBtn').textContent = currentQuestionIndex === total - 1
            ? 'Submit Examination ✓'
            : 'Next Question →';

        // Hide warning on new question
        hide('answerWarning');

        // Transition animation
        const block = el('questionBlock');
        block.classList.remove('q-transition');
        void block.offsetWidth; // reflow
        block.classList.add('q-transition');
    }

    function selectOption(index) {
        el('optionsContainer').querySelectorAll('.option').forEach(o => o.classList.remove('selected'));
        el('optionsContainer').querySelectorAll('.option')[index].classList.add('selected');
        userAnswers[currentQuestionIndex] = index;
        // Hide warning the moment user selects an answer
        hide('answerWarning');
    }

    function nextQuestion() {
        if (userAnswers[currentQuestionIndex] === undefined) {
            show('answerWarning');
            shake('questionBlock');
            return;
        }

        hide('answerWarning');
        currentQuestionIndex++;
        if (currentQuestionIndex < quizData.questions.length) {
            displayQuestion();
        } else {
            finishQuiz();
        }
    }

    function finishQuiz() {
        clearInterval(timerInterval);
        const timeTaken = Math.floor((Date.now() - startTime) / 1000);

        let score = 0;
        const catScores = {};

        quizData.questions.forEach((q, i) => {
            const cat = (q.category || 'General').trim();
            if (!catScores[cat]) catScores[cat] = { correct: 0, total: 0 };
            catScores[cat].total++;

            // Answer is a letter (A/B/C/D) — compare against LETTERS[selectedIndex]
            const chosen = userAnswers[i] !== undefined ? LETTERS[userAnswers[i]] : null;
            if (chosen === q.answer) {
                score++;
                catScores[cat].correct++;
            }
        });

        showResults(score, catScores, timeTaken);
    }

    // ── RESULTS ────────────────────────────────────────────────────────────
    function showResults(score, catScores, timeTaken) {
        hide('quizScreen');
        show('resultScreen');

        const total = quizData.questions.length;
        const pct   = Math.round((score / total) * 100);

        el('resultAvatar').textContent      = currentStudent.name.charAt(0).toUpperCase();
        el('resultStudentName').textContent = currentStudent.name;
        el('resultStudentId').textContent   = currentStudent.id;

        el('scoreNum').textContent    = score;
        el('scoreTotal').textContent  = total;
        el('scorePct').textContent    = pct + '%';
        el('statCorrect').textContent = score;
        el('statWrong').textContent   = total - score;
        el('statTime').textContent    = formatTime(timeTaken);

        const verdicts = [
            [90, 'Outstanding — a true scholar!'],
            [70, 'Excellent work — well done.'],
            [50, 'A solid attempt — keep studying.'],
            [0,  'Keep practising — you will improve.'],
        ];
        el('resultMessage').textContent = verdicts.find(([t]) => pct >= t)[1];

        const catDiv = el('categoryScores');
        catDiv.innerHTML = '';
        Object.entries(catScores).forEach(([cat, data]) => {
            const cp  = Math.round((data.correct / data.total) * 100);
            const row = document.createElement('div');
            row.className = 'cat-row';
            row.innerHTML = `
                <span class="cat-tag cat-${cat.toLowerCase()}" style="min-width:80px;text-align:center">${cat}</span>
                <div class="cat-bar-wrap"><div class="cat-bar" style="width:${cp}%"></div></div>
                <span class="cat-score-text">${data.correct}/${data.total}&nbsp; ${cp}%</span>
            `;
            catDiv.appendChild(row);
        });
    }

    function restartQuiz() {
        hide('resultScreen');
        show('loginScreen');
        el('studentId').value = '';
        el('loginError').classList.add('hidden');
        currentStudent = null;
    }

    // ── DIAGRAM ────────────────────────────────────────────────────────────
    function renderDiagram(q) {
        const area = el('diagramArea');
        area.innerHTML = '';

        const hasDiagramRef = /\[refer to diagram\]/i.test(q.question);

        if (q.image) {
            const safeCaption = `Diagram — Question ${currentQuestionIndex + 1}`;
            const wrap = document.createElement('div');
            wrap.className = 'diagram-wrap';
            wrap.innerHTML = `
                <div class="diagram-header">
                    <span class="diagram-label">📐 ${safeCaption}</span>
                    <button class="diagram-expand-btn" id="expandBtn">
                        ${iconExpand()} Expand
                    </button>
                </div>
                <div class="diagram-img-wrap" id="diagramImgWrap">
                    <img class="diagram-img"
                         src="${q.image}"
                         alt="${safeCaption}"
                         title="Click to view full size">
                </div>
            `;
            area.appendChild(wrap);

            // Events
            wrap.querySelector('#expandBtn').addEventListener('click', () => toggleDiagram());
            wrap.querySelector('.diagram-img').addEventListener('click', () => {
                showLightbox(q.image, safeCaption);
            });

        } else if (hasDiagramRef) {
            area.innerHTML = `
                <div class="diagram-note">
                    ${iconImage()}
                    Refer to the diagram / figure provided in your question paper
                </div>
            `;
        }
    }

    function toggleDiagram() {
        const wrap = el('diagramImgWrap');
        const btn  = el('expandBtn');
        const expanded = wrap.classList.toggle('expanded');
        btn.innerHTML  = expanded
            ? `${iconCollapse()} Collapse`
            : `${iconExpand()} Expand`;
    }

    // ── LIGHTBOX ───────────────────────────────────────────────────────────
    function showLightbox(src, caption) {
        el('lightboxImg').src             = src;
        el('lightboxCaption').textContent = caption || '';
        el('lightbox').classList.remove('hidden');
        document.body.style.overflow      = 'hidden';
    }

    function hideLightbox() {
        el('lightbox').classList.add('hidden');
        document.body.style.overflow = '';
    }

    // ── SVG ICONS ──────────────────────────────────────────────────────────
    function iconExpand() {
        return `<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 3.5V1H3.5M6.5 1H9V3.5M9 6.5V9H6.5M3.5 9H1V6.5"/></svg>`;
    }
    function iconCollapse() {
        return `<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3.5 1V3.5H1M9 3.5H6.5V1M6.5 9V6.5H9M1 6.5H3.5V9"/></svg>`;
    }
    function iconImage() {
        return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="1" width="14" height="14" rx="2"/><path d="M4 11l3-4 2.5 3L11 7l3 4"/><circle cx="5.5" cy="5.5" r="1"/></svg>`;
    }

    // ── Kick off ───────────────────────────────────────────────────────────
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();