// TypePulse Main Application Engine
class TypePulseApp {
  constructor() {
    this.mode = localStorage.getItem("typepulse_mode") || "time";
    this.timeOption = parseInt(localStorage.getItem("typepulse_time_option") || "30", 10);
    this.wordOption = parseInt(localStorage.getItem("typepulse_word_option") || "25", 10);
    this.quoteLength = localStorage.getItem("typepulse_quote_length") || "medium";
    this.difficulty = localStorage.getItem("typepulse_difficulty") || "easy";
    this.punctuation = localStorage.getItem("typepulse_punctuation") === "true";
    this.numbers = localStorage.getItem("typepulse_numbers") === "true";
    this.liveStats = localStorage.getItem("typepulse_live_stats") !== "false";
    this.ghostMode = localStorage.getItem("typepulse_ghost_mode") === "true";
    this.faahMode = localStorage.getItem("typepulse_faah_mode") === "true";

    // Default to emerald green theme
    const savedTheme = localStorage.getItem("typepulse_theme");
    this.activeTheme = (savedTheme && savedTheme !== "classic") ? savedTheme : "emerald";
    this.activeFont = localStorage.getItem("typepulse_font") || "geist";

    // Thocks counter
    this.thockCount = parseInt(localStorage.getItem("typepulse_thocks") || "8477", 10);

    // Test runtime state
    this.status = "idle"; // "idle" | "running" | "finished"
    this.words = [];
    this.wordIndex = 0;
    this.typedWord = "";
    this.wordInputs = []; // Array of typed strings for each word
    this.wordScores = {}; // Stores per-word scoring breakdown for reversible backspacing
    this.startTime = null;
    this.timerInterval = null;
    this.timeLeft = this.timeOption;
    this.elapsedSeconds = 0;
    this.wpmHistory = [];

    // Counters
    this.correctChars = 0;
    this.incorrectChars = 0;
    this.extraChars = 0;
    this.totalKeystrokes = 0;
    this.quoteAuthor = "";

    // DOM references
    this.wordsContainer = document.getElementById("words-container");
    this.wordsWrapper = document.getElementById("words-wrapper");
    this.caret = document.getElementById("caret");
    this.hiddenInput = document.getElementById("hidden-input");
    this.timerDisplay = document.getElementById("live-timer");
    this.liveWpmDisplay = document.getElementById("live-wpm");
    this.liveAccDisplay = document.getElementById("live-acc");
    this.testArea = document.getElementById("test-area");
    this.resultsArea = document.getElementById("results-area");
    this.zenFinishBtn = document.getElementById("zen-finish-btn");
    this.quoteSourceDisplay = document.getElementById("quote-source");
    this.thockDisplay = document.getElementById("thock-count");

    // Initialize sound engine states
    soundManager.faahEnabled = this.faahMode;

    // Hard words pool
    this.hardWordsPool = [];
    this.loadHardWords();

    // Initialize components
    this.keyboard = new VirtualKeyboard("virtual-keyboard-container");
    this.chart = new WpmChart("wpm-chart");

    this.applyTheme(this.activeTheme);
    this.applyFont(this.activeFont);
    this.applyGhostMode(this.ghostMode);
    this.updateThockDisplay();
    this.initSettingsModal();
    this.initModeControls();
    this.initEventListeners();

    // Start initial test
    this.resetTest();
  }

  async loadHardWords() {
    try {
      const res = await fetch("data/english_1k.json");
      if (res.ok) {
        this.hardWordsPool = await res.json();
      }
    } catch (e) {
      this.hardWordsPool = typeof DEFAULT_WORDS !== "undefined" ? DEFAULT_WORDS : [];
    }
  }

  // -------------------------------------------------------------
  // Theme & Appearance
  // -------------------------------------------------------------
  applyTheme(theme) {
    this.activeTheme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("typepulse_theme", theme);

    const themeSelect = document.getElementById("setting-theme-select");
    if (themeSelect && themeSelect.value !== theme) {
      themeSelect.value = theme;
    }
  }

  applyFont(font) {
    this.activeFont = font;
    document.documentElement.setAttribute("data-font", font);
    localStorage.setItem("typepulse_font", font);

    const fontSelect = document.getElementById("setting-font-select");
    if (fontSelect && fontSelect.value !== font) {
      fontSelect.value = font;
    }

    requestAnimationFrame(() => this.updateCaret());
  }

  applyGhostMode(enabled) {
    this.ghostMode = enabled;
    localStorage.setItem("typepulse_ghost_mode", String(enabled));
    if (this.wordsWrapper) {
      this.wordsWrapper.classList.toggle("ghost-mode", enabled);
    }
  }

  updateThockDisplay() {
    if (this.thockDisplay) {
      this.thockDisplay.textContent = this.thockCount.toLocaleString();
    }
  }

  incrementThocks() {
    this.thockCount++;
    this.updateThockDisplay();
    if (this.thockCount % 5 === 0) {
      localStorage.setItem("typepulse_thocks", String(this.thockCount));
    }
  }

  // -------------------------------------------------------------
  // Word & Quote Generation
  // -------------------------------------------------------------
  generateWords() {
    let pool = typeof DEFAULT_WORDS !== "undefined" ? DEFAULT_WORDS : ["the", "quick", "brown", "fox", "jumps", "over", "lazy", "dog"];
    if (this.difficulty === "hard" && this.hardWordsPool.length > 0) {
      pool = this.hardWordsPool;
    }

    const punctuationMarks = [".", ",", "!", "?", ";", ":"];

    let count = 60;
    if (this.mode === "words") {
      count = this.wordOption;
    } else if (this.mode === "time") {
      count = Math.max(90, this.timeOption * 4);
    } else if (this.mode === "zen") {
      count = 250;
    }

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const chosen = [];
    while (chosen.length < count) {
      for (const w of shuffled) {
        if (chosen.length >= count) break;
        let word = w;
        if (this.numbers && Math.random() < 0.15) {
          word = String(Math.floor(Math.random() * 900) + 10);
        } else if (this.punctuation && Math.random() < 0.25) {
          const mark = punctuationMarks[Math.floor(Math.random() * punctuationMarks.length)];
          word = word + mark;
        }
        chosen.push(word);
      }
    }
    return chosen;
  }

  getQuote() {
    let quotes = typeof DEFAULT_QUOTES !== "undefined" ? DEFAULT_QUOTES : [];
    if (!quotes.length) {
      return { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", from: "Winston Churchill" };
    }

    const filtered = quotes.filter((q) => {
      const len = q.text.length;
      if (this.quoteLength === "short") return len < 100;
      if (this.quoteLength === "medium") return len >= 100 && len <= 200;
      if (this.quoteLength === "long") return len > 200;
      return true;
    });

    const pool = filtered.length ? filtered : quotes;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // -------------------------------------------------------------
  // Test Lifecycle
  // -------------------------------------------------------------
  resetTest() {
    clearInterval(this.timerInterval);
    this.status = "idle";
    this.wordIndex = 0;
    this.typedWord = "";
    this.wordInputs = [];
    this.wordScores = {};
    this.startTime = null;
    this.elapsedSeconds = 0;
    this.wpmHistory = [];

    this.correctChars = 0;
    this.incorrectChars = 0;
    this.extraChars = 0;
    this.totalKeystrokes = 0;
    this.quoteAuthor = "";

    if (this.hiddenInput) {
      this.hiddenInput.value = "";
    }

    if (this.mode === "quote") {
      const q = this.getQuote();
      this.words = q.text.split(" ");
      this.quoteAuthor = q.from || "Unknown";
      if (this.quoteSourceDisplay) {
        this.quoteSourceDisplay.textContent = `— ${this.quoteAuthor}`;
        this.quoteSourceDisplay.style.display = "block";
      }
    } else {
      this.words = this.generateWords();
      if (this.quoteSourceDisplay) {
        this.quoteSourceDisplay.style.display = "none";
      }
    }

    if (this.mode === "time") {
      this.timeLeft = this.timeOption;
      this.updateTimerDisplay(this.timeLeft);
    } else if (this.mode === "words") {
      this.updateTimerDisplay(`0 / ${this.wordOption}`);
    } else if (this.mode === "quote") {
      this.updateTimerDisplay(`Quote`);
    } else {
      this.updateTimerDisplay(`Zen`);
    }

    if (this.zenFinishBtn) {
      this.zenFinishBtn.style.display = this.mode === "zen" ? "inline-flex" : "none";
    }

    this.updateLiveStats(0, 100);

    this.resultsArea.style.display = "none";
    this.testArea.style.display = "flex";
    this.testArea.style.opacity = "1";

    if (this.wordsContainer) {
      this.wordsContainer.style.transform = "translateY(0)";
    }

    this.renderWords();
    this.focusInput();
  }

  startTest() {
    this.status = "running";
    this.startTime = Date.now();
    this.elapsedSeconds = 0;
    this.wpmHistory = [{ second: 0, wpm: 0 }];

    this.timerInterval = setInterval(() => {
      this.elapsedSeconds++;
      const currentWpm = this.calculateWpm();
      this.wpmHistory.push({ second: this.elapsedSeconds, wpm: currentWpm });

      if (this.mode === "time") {
        this.timeLeft--;
        this.updateTimerDisplay(this.timeLeft);
        if (this.timeLeft <= 0) {
          this.finishTest();
          return;
        }
      } else if (this.mode === "zen") {
        this.updateTimerDisplay(`${this.elapsedSeconds}s`);
      }

      this.updateLiveStats(currentWpm, this.calculateAccuracy());
    }, 1000);
  }

  finishTest() {
    clearInterval(this.timerInterval);
    this.status = "finished";

    const elapsed = Math.max(1, (Date.now() - this.startTime) / 1000);
    const wpm = this.calculateWpm(elapsed);
    const rawWpm = this.calculateRawWpm(elapsed);
    const accuracy = this.calculateAccuracy();
    const consistency = this.calculateConsistency();

    if (this.caret) {
      this.caret.style.opacity = "0";
    }

    this.testArea.style.display = "none";
    this.resultsArea.style.display = "block";

    document.getElementById("res-wpm").textContent = String(wpm);
    document.getElementById("res-acc").textContent = `${accuracy}%`;
    document.getElementById("res-raw").textContent = String(rawWpm);
    document.getElementById("res-chars").textContent = `${this.correctChars} / ${this.incorrectChars} / ${this.extraChars}`;
    document.getElementById("res-consistency").textContent = `${consistency}%`;
    document.getElementById("res-time").textContent = `${Math.round(elapsed)}s`;

    const pbKey = `typepulse_pb_${this.mode}_${this.mode === "time" ? this.timeOption : this.mode === "words" ? this.wordOption : "std"}`;
    const prevPb = parseInt(localStorage.getItem(pbKey) || "0", 10);
    const isNewPb = wpm > prevPb;
    if (isNewPb) {
      localStorage.setItem(pbKey, String(wpm));
    }
    const pbBadge = document.getElementById("new-pb-badge");
    if (pbBadge) {
      pbBadge.style.display = isNewPb && wpm > 0 ? "inline-flex" : "none";
    }

    if (this.wpmHistory.length < 2) {
      this.wpmHistory.push({ second: Math.round(elapsed), wpm: wpm });
    }
    this.chart.draw(this.wpmHistory);
  }

  // -------------------------------------------------------------
  // Calculations
  // -------------------------------------------------------------
  calculateWpm(elapsedSec) {
    const elapsedMinutes = (elapsedSec || Math.max(1, (Date.now() - (this.startTime || Date.now())) / 1000)) / 60;
    return Math.max(0, Math.round((this.correctChars / 5) / elapsedMinutes));
  }

  calculateRawWpm(elapsedSec) {
    const elapsedMinutes = (elapsedSec || Math.max(1, (Date.now() - (this.startTime || Date.now())) / 1000)) / 60;
    const totalTyped = this.correctChars + this.incorrectChars + this.extraChars;
    return Math.max(0, Math.round((totalTyped / 5) / elapsedMinutes));
  }

  calculateAccuracy() {
    if (this.totalKeystrokes === 0) return 100;
    return Math.max(0, Math.min(100, Math.round((this.correctChars / this.totalKeystrokes) * 100)));
  }

  calculateConsistency() {
    if (this.wpmHistory.length < 3) return 100;
    const wpms = this.wpmHistory.map((h) => h.wpm);
    const avg = wpms.reduce((a, b) => a + b, 0) / wpms.length;
    if (avg === 0) return 100;
    const variance = wpms.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / wpms.length;
    const stdDev = Math.sqrt(variance);
    const cv = (stdDev / avg) * 100;
    return Math.max(0, Math.min(100, Math.round(100 - cv)));
  }

  updateTimerDisplay(text) {
    if (this.timerDisplay) {
      this.timerDisplay.textContent = text;
    }
  }

  updateLiveStats(wpm, acc) {
    if (!this.liveStats) {
      if (this.liveWpmDisplay) this.liveWpmDisplay.parentElement.style.opacity = "0";
      if (this.liveAccDisplay) this.liveAccDisplay.parentElement.style.opacity = "0";
      return;
    }
    if (this.liveWpmDisplay) {
      this.liveWpmDisplay.parentElement.style.opacity = "1";
      this.liveWpmDisplay.textContent = String(wpm);
    }
    if (this.liveAccDisplay) {
      this.liveAccDisplay.parentElement.style.opacity = "1";
      this.liveAccDisplay.textContent = `${acc}%`;
    }
  }

  // -------------------------------------------------------------
  // Rendering & Caret Management
  // -------------------------------------------------------------
  renderWords() {
    if (!this.wordsContainer) return;
    this.wordsContainer.innerHTML = "";

    // Insert dedicated floating caret inside wordsContainer so they translate together
    const caretEl = document.createElement("div");
    caretEl.id = "caret";
    caretEl.className = "floating-caret";
    this.wordsContainer.appendChild(caretEl);
    this.caret = caretEl;

    this.words.forEach((wordText, wIdx) => {
      const wordDiv = document.createElement("div");
      wordDiv.className = `word ${wIdx === this.wordIndex ? "active" : ""}`;
      wordDiv.id = `w-${wIdx}`;

      for (let cIdx = 0; cIdx < wordText.length; cIdx++) {
        const charSpan = document.createElement("span");
        charSpan.className = "char";
        charSpan.textContent = wordText[cIdx];
        charSpan.id = `c-${wIdx}-${cIdx}`;
        wordDiv.appendChild(charSpan);
      }

      this.wordsContainer.appendChild(wordDiv);
    });

    this.updateActiveWordVisuals();
    this.adjustLineScroll();
    requestAnimationFrame(() => this.updateCaret());
  }

  updateActiveWordVisuals() {
    const activeWordEl = document.getElementById(`w-${this.wordIndex}`);
    if (!activeWordEl) return;

    const targetWord = this.words[this.wordIndex] || "";
    const typed = this.typedWord;

    // Remove existing extra chars
    activeWordEl.querySelectorAll(".char.extra").forEach((el) => el.remove());

    // Update character correctness: ONLY typed letters turn white (.correct) or red (.incorrect)
    for (let i = 0; i < targetWord.length; i++) {
      const charEl = document.getElementById(`c-${this.wordIndex}-${i}`);
      if (!charEl) continue;
      charEl.classList.remove("correct", "incorrect");

      if (i < typed.length) {
        if (typed[i] === targetWord[i]) {
          charEl.classList.add("correct");
        } else {
          charEl.classList.add("incorrect");
        }
      }
    }

    // Append extra chars if user typed beyond word length (capped to 15)
    if (typed.length > targetWord.length) {
      const extraLimit = Math.min(typed.length, targetWord.length + 15);
      for (let i = targetWord.length; i < extraLimit; i++) {
        const extraSpan = document.createElement("span");
        extraSpan.className = "char extra";
        extraSpan.textContent = typed[i];
        activeWordEl.appendChild(extraSpan);
      }
    }

    this.updateCaret();
  }

  // Position caret relative to wordsContainer coordinate system
  updateCaret() {
    if (!this.caret || !this.wordsContainer || this.status === "finished") return;

    const activeWordEl = document.getElementById(`w-${this.wordIndex}`);
    if (!activeWordEl) {
      this.caret.style.opacity = "0";
      return;
    }

    const containerRect = this.wordsContainer.getBoundingClientRect();
    let left = 0;
    let top = 0;
    let height = 28;

    if (this.typedWord.length === 0) {
      // Position before first character of active word
      const firstChar = activeWordEl.querySelector(".char");
      if (firstChar) {
        const charRect = firstChar.getBoundingClientRect();
        left = charRect.left - containerRect.left;
        top = charRect.top - containerRect.top;
        height = charRect.height;
      } else {
        const wordRect = activeWordEl.getBoundingClientRect();
        left = wordRect.left - containerRect.left;
        top = wordRect.top - containerRect.top;
        height = wordRect.height;
      }
    } else {
      // Position after the last typed character
      const allChars = activeWordEl.querySelectorAll(".char");
      const targetChar = allChars[this.typedWord.length - 1];
      if (targetChar) {
        const charRect = targetChar.getBoundingClientRect();
        left = charRect.right - containerRect.left;
        top = charRect.top - containerRect.top;
        height = charRect.height;
      } else {
        const wordRect = activeWordEl.getBoundingClientRect();
        left = wordRect.right - containerRect.left;
        top = wordRect.top - containerRect.top;
        height = wordRect.height;
      }
    }

    this.caret.style.left = `${Math.round(left)}px`;
    this.caret.style.top = `${Math.round(top)}px`;
    this.caret.style.height = `${Math.round(height)}px`;
    this.caret.style.opacity = "1";

    this.caret.classList.add("typing");
    clearTimeout(this.caretTypingTimeout);
    this.caretTypingTimeout = setTimeout(() => {
      if (this.caret) {
        this.caret.classList.remove("typing");
      }
    }, 500);
  }

  // Smooth line scrolling: keeps active line centered and visible
  adjustLineScroll() {
    const activeWord = document.getElementById(`w-${this.wordIndex}`);
    if (!activeWord || !this.wordsContainer) return;

    // Calculate line height based on actual word height + row gap
    const firstWord = this.wordsContainer.querySelector(".word");
    const wordHeight = firstWord ? firstWord.offsetHeight : 38;
    const rowGap = 12;
    const lineHeight = wordHeight + rowGap;

    // Current line index (0-based)
    const currentLine = Math.round(activeWord.offsetTop / lineHeight);

    // Keep active word in line 1 or line 2; when on line 3+, scroll up line by line
    let translateY = 0;
    if (currentLine >= 2) {
      translateY = -((currentLine - 1) * lineHeight);
    }

    this.wordsContainer.style.transform = `translateY(${translateY}px)`;
    requestAnimationFrame(() => this.updateCaret());
  }

  // -------------------------------------------------------------
  // Input Handling & Backspace Operations
  // -------------------------------------------------------------
  jumpToPreviousWord(clearWord = false) {
    if (this.wordIndex <= 0) return;

    const currentWordEl = document.getElementById(`w-${this.wordIndex}`);
    if (currentWordEl) {
      currentWordEl.classList.remove("active");
    }

    this.wordIndex--;
    const prevWordEl = document.getElementById(`w-${this.wordIndex}`);
    if (prevWordEl) {
      prevWordEl.classList.add("active");
      prevWordEl.classList.remove("typed");
      prevWordEl.classList.remove("has-error");
    }

    // Revert recorded score for this word
    const score = this.wordScores[this.wordIndex];
    if (score) {
      this.correctChars = Math.max(0, this.correctChars - score.correct);
      this.incorrectChars = Math.max(0, this.incorrectChars - score.incorrect);
      this.extraChars = Math.max(0, this.extraChars - score.extra);
      this.totalKeystrokes = Math.max(0, this.totalKeystrokes - score.keystrokes);
      delete this.wordScores[this.wordIndex];
    }

    if (clearWord) {
      this.typedWord = "";
      this.wordInputs[this.wordIndex] = "";
    } else {
      this.typedWord = this.wordInputs[this.wordIndex] || "";
    }

    if (this.mode === "words") {
      this.updateTimerDisplay(`${this.wordIndex} / ${this.wordOption}`);
    }

    this.updateActiveWordVisuals();
    this.adjustLineScroll();
  }

  handleKeyInput(e) {
    if (this.status === "finished") return;

    this.incrementThocks();

    // Backspace handling
    if (e.key === "Backspace") {
      e.preventDefault();

      const isWordDelete = e.ctrlKey || e.altKey || e.metaKey;

      if (isWordDelete) {
        if (this.typedWord.length > 0) {
          this.typedWord = "";
          this.updateActiveWordVisuals();
          this.adjustLineScroll();
        } else if (this.wordIndex > 0) {
          this.jumpToPreviousWord(true);
        }
        return;
      }

      if (this.typedWord.length > 0) {
        this.typedWord = this.typedWord.slice(0, -1);
        this.updateActiveWordVisuals();
        this.adjustLineScroll();
      } else if (this.wordIndex > 0) {
        this.jumpToPreviousWord(false);
      }
      return;
    }

    // Delete key handling
    if (e.key === "Delete") {
      e.preventDefault();
      if (this.typedWord.length > 0) {
        this.typedWord = this.typedWord.slice(0, -1);
        this.updateActiveWordVisuals();
        this.adjustLineScroll();
      }
      return;
    }

    // Space: Submit current word and advance
    if (e.key === " ") {
      e.preventDefault();
      if (this.typedWord.length === 0) return; // Do not advance on empty word

      if (this.status === "idle") {
        this.startTest();
      }

      const targetWord = this.words[this.wordIndex] || "";
      const typed = this.typedWord;

      // Score the word
      let wordCorrect = true;
      let wCorrect = 0;
      let wIncorrect = 0;
      let wExtra = 0;

      for (let i = 0; i < targetWord.length; i++) {
        if (i < typed.length && typed[i] === targetWord[i]) {
          wCorrect++;
        } else {
          wordCorrect = false;
          wIncorrect++;
        }
      }
      if (typed.length > targetWord.length) {
        wExtra += typed.length - targetWord.length;
        wordCorrect = false;
      }
      if (wordCorrect) {
        wCorrect++; // count space
      }

      this.correctChars += wCorrect;
      this.incorrectChars += wIncorrect;
      this.extraChars += wExtra;
      this.totalKeystrokes += typed.length + 1;

      // Save score for reversible backspacing
      this.wordScores[this.wordIndex] = {
        correct: wCorrect,
        incorrect: wIncorrect,
        extra: wExtra,
        keystrokes: typed.length + 1
      };

      this.wordInputs[this.wordIndex] = typed;
      const prevWordEl = document.getElementById(`w-${this.wordIndex}`);
      if (prevWordEl) {
        prevWordEl.classList.remove("active");
        prevWordEl.classList.add("typed");
        if (!wordCorrect) {
          prevWordEl.classList.add("has-error");
        }
      }

      this.wordIndex++;
      this.typedWord = "";

      if (this.mode === "words") {
        this.updateTimerDisplay(`${this.wordIndex} / ${this.wordOption}`);
      }

      if (this.wordIndex >= this.words.length) {
        this.finishTest();
        return;
      }

      const nextWordEl = document.getElementById(`w-${this.wordIndex}`);
      if (nextWordEl) {
        nextWordEl.classList.add("active");
      }

      this.updateActiveWordVisuals();
      this.adjustLineScroll();
      return;
    }

    // Printable single character
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();

      const targetWord = this.words[this.wordIndex] || "";

      // Limit runaway typing on a single word to prevent excessive wrapping
      if (this.typedWord.length >= targetWord.length + 15) {
        return;
      }

      if (this.status === "idle") {
        this.startTest();
      }

      const expectedChar = targetWord[this.typedWord.length];

      this.totalKeystrokes++;
      if (expectedChar && e.key === expectedChar) {
        // Correct hit
      } else {
        soundManager.playWrong();
      }

      this.typedWord += e.key;
      this.updateActiveWordVisuals();
      this.adjustLineScroll(); // Ensure view stays aligned if word wrapped

      // Finish if final word is fully completed
      if (this.wordIndex === this.words.length - 1 && this.typedWord === targetWord) {
        for (let i = 0; i < targetWord.length; i++) {
          this.correctChars++;
        }
        this.finishTest();
      }
    }
  }

  focusInput() {
    if (this.hiddenInput) {
      this.hiddenInput.focus();
      // Hide the mobile tap hint once the user interacts
      const tapHint = document.getElementById("tap-hint");
      if (tapHint) tapHint.classList.add("hidden");
    }
  }

  // -------------------------------------------------------------
  // Controls & Modals
  // -------------------------------------------------------------
  initModeControls() {
    document.querySelectorAll(".mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".mode-tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.mode = btn.dataset.mode;
        localStorage.setItem("typepulse_mode", this.mode);

        document.getElementById("time-options").style.display = this.mode === "time" ? "inline-flex" : "none";
        document.getElementById("word-options").style.display = this.mode === "words" ? "inline-flex" : "none";
        document.getElementById("quote-options").style.display = this.mode === "quote" ? "inline-flex" : "none";

        this.resetTest();
      });
    });

    document.querySelectorAll(".time-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".time-opt").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.timeOption = parseInt(btn.dataset.time, 10);
        localStorage.setItem("typepulse_time_option", String(this.timeOption));
        this.resetTest();
      });
    });

    document.querySelectorAll(".word-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".word-opt").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.wordOption = parseInt(btn.dataset.words, 10);
        localStorage.setItem("typepulse_word_option", String(this.wordOption));
        this.resetTest();
      });
    });

    document.querySelectorAll(".quote-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".quote-opt").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.quoteLength = btn.dataset.quote;
        localStorage.setItem("typepulse_quote_length", this.quoteLength);
        this.resetTest();
      });
    });

    const punctBtn = document.getElementById("toggle-punctuation");
    if (punctBtn) {
      punctBtn.classList.toggle("active", this.punctuation);
      punctBtn.addEventListener("click", () => {
        this.punctuation = !this.punctuation;
        localStorage.setItem("typepulse_punctuation", String(this.punctuation));
        punctBtn.classList.toggle("active", this.punctuation);
        this.resetTest();
      });
    }

    const numBtn = document.getElementById("toggle-numbers");
    if (numBtn) {
      numBtn.classList.toggle("active", this.numbers);
      numBtn.addEventListener("click", () => {
        this.numbers = !this.numbers;
        localStorage.setItem("typepulse_numbers", String(this.numbers));
        numBtn.classList.toggle("active", this.numbers);
        this.resetTest();
      });
    }

    const easyBtn = document.getElementById("diff-easy");
    const hardBtn = document.getElementById("diff-hard");
    if (easyBtn && hardBtn) {
      easyBtn.classList.toggle("active", this.difficulty === "easy");
      hardBtn.classList.toggle("active", this.difficulty === "hard");

      easyBtn.addEventListener("click", () => {
        easyBtn.classList.add("active");
        hardBtn.classList.remove("active");
        this.difficulty = "easy";
        localStorage.setItem("typepulse_difficulty", "easy");
        this.resetTest();
      });

      hardBtn.addEventListener("click", () => {
        hardBtn.classList.add("active");
        easyBtn.classList.remove("active");
        this.difficulty = "hard";
        localStorage.setItem("typepulse_difficulty", "hard");
        this.resetTest();
      });
    }

    const activeModeBtn = document.querySelector(`.mode-tab[data-mode="${this.mode}"]`);
    if (activeModeBtn) activeModeBtn.click();
    const activeTimeBtn = document.querySelector(`.time-opt[data-time="${this.timeOption}"]`);
    if (activeTimeBtn) activeTimeBtn.classList.add("active");
    const activeWordBtn = document.querySelector(`.word-opt[data-words="${this.wordOption}"]`);
    if (activeWordBtn) activeWordBtn.classList.add("active");
    const activeQuoteBtn = document.querySelector(`.quote-opt[data-quote="${this.quoteLength}"]`);
    if (activeQuoteBtn) activeQuoteBtn.classList.add("active");
  }

  initSettingsModal() {
    const modal = document.getElementById("settings-modal");
    const openBtn = document.getElementById("open-settings-btn");
    const closeBtn = document.getElementById("close-settings-btn");

    if (openBtn && modal) {
      openBtn.addEventListener("click", () => modal.classList.add("open"));
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener("click", () => modal.classList.remove("open"));
    }
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
    }

    const themeSelect = document.getElementById("setting-theme-select");
    if (themeSelect) {
      themeSelect.value = this.activeTheme;
      themeSelect.addEventListener("change", (e) => {
        this.applyTheme(e.target.value);
      });
    }

    const fontSelect = document.getElementById("setting-font-select");
    if (fontSelect) {
      fontSelect.value = this.activeFont;
      fontSelect.addEventListener("change", (e) => {
        this.applyFont(e.target.value);
      });
    }

    const modeSystem = document.getElementById("mode-system");
    const modeLight = document.getElementById("mode-light");
    const modeDark = document.getElementById("mode-dark");
    if (modeLight) {
      modeLight.addEventListener("click", () => {
        modeLight.classList.add("active");
        if (modeDark) modeDark.classList.remove("active");
        if (modeSystem) modeSystem.classList.remove("active");
        this.applyTheme("light");
      });
    }
    if (modeDark) {
      modeDark.addEventListener("click", () => {
        modeDark.classList.add("active");
        if (modeLight) modeLight.classList.remove("active");
        if (modeSystem) modeSystem.classList.remove("active");
        this.applyTheme("emerald");
      });
    }
    if (modeSystem) {
      modeSystem.addEventListener("click", () => {
        modeSystem.classList.add("active");
        if (modeLight) modeLight.classList.remove("active");
        if (modeDark) modeDark.classList.remove("active");
        const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        this.applyTheme(prefersDark ? "emerald" : "light");
      });
    }

    const soundToggle = document.getElementById("setting-sound-toggle");
    if (soundToggle) {
      soundToggle.checked = soundManager.soundEnabled;
      soundToggle.addEventListener("change", (e) => {
        soundManager.setSoundEnabled(e.target.checked);
        this.updateHeaderSoundIcon();
      });
    }

    const volumeSlider = document.getElementById("setting-volume-slider");
    const volumeDisplay = document.getElementById("volume-val-display");
    if (volumeSlider) {
      volumeSlider.value = Math.round(soundManager.volume * 100);
      if (volumeDisplay) volumeDisplay.textContent = `${volumeSlider.value}%`;

      volumeSlider.addEventListener("input", (e) => {
        const val = parseInt(e.target.value, 10);
        soundManager.setVolume(val / 100);
        if (volumeDisplay) volumeDisplay.textContent = `${val}%`;
      });
    }

    const kbToggle = document.getElementById("setting-keyboard-toggle");
    if (kbToggle) {
      kbToggle.checked = this.keyboard.visible;
      kbToggle.addEventListener("change", (e) => {
        this.keyboard.setVisible(e.target.checked);
      });
    }

    const liveStatsToggle = document.getElementById("setting-livestats-toggle");
    if (liveStatsToggle) {
      liveStatsToggle.checked = this.liveStats;
      liveStatsToggle.addEventListener("change", (e) => {
        this.liveStats = e.target.checked;
        localStorage.setItem("typepulse_live_stats", String(this.liveStats));
        this.updateLiveStats(0, 100);
      });
    }

    const ghostToggle = document.getElementById("setting-ghost-toggle");
    if (ghostToggle) {
      ghostToggle.checked = this.ghostMode;
      ghostToggle.addEventListener("change", (e) => {
        this.applyGhostMode(e.target.checked);
      });
    }

    const faahToggle = document.getElementById("setting-faah-toggle");
    if (faahToggle) {
      faahToggle.checked = this.faahMode;
      faahToggle.addEventListener("change", (e) => {
        this.faahMode = e.target.checked;
        soundManager.faahEnabled = this.faahMode;
        localStorage.setItem("typepulse_faah_mode", String(this.faahMode));
      });
    }
  }

  initEventListeners() {
    if (this.hiddenInput) {
      this.hiddenInput.addEventListener("keydown", (e) => this.handleKeyInput(e));
    }

    if (this.wordsWrapper) {
      this.wordsWrapper.addEventListener("click", () => this.focusInput());
      // Mobile: tap-to-type brings up virtual keyboard on touch devices
      this.wordsWrapper.addEventListener("touchstart", () => {
        this.focusInput();
      }, { passive: true });
    }

    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const modal = document.getElementById("settings-modal");
        if (modal) modal.classList.toggle("open");
        return;
      }

      if (e.key === "Escape") {
        const modal = document.getElementById("settings-modal");
        if (modal && modal.classList.contains("open")) {
          modal.classList.remove("open");
          this.focusInput();
          return;
        }
      }

      if (e.key === "Tab") {
        e.preventDefault();
        this.resetTest();
        return;
      }
    });

    window.addEventListener("resize", () => {
      this.adjustLineScroll();
      this.updateCaret();
    });

    const restartBtn = document.getElementById("restart-test-btn");
    if (restartBtn) {
      restartBtn.addEventListener("click", () => this.resetTest());
    }

    const resRestartBtn = document.getElementById("res-restart-btn");
    if (resRestartBtn) {
      resRestartBtn.addEventListener("click", () => this.resetTest());
    }

    const resNextBtn = document.getElementById("res-next-btn");
    if (resNextBtn) {
      resNextBtn.addEventListener("click", () => this.resetTest());
    }

    if (this.zenFinishBtn) {
      this.zenFinishBtn.addEventListener("click", () => this.finishTest());
    }

    const headerSoundBtn = document.getElementById("header-sound-btn");
    if (headerSoundBtn) {
      headerSoundBtn.addEventListener("click", () => {
        soundManager.setSoundEnabled(!soundManager.soundEnabled);
        this.updateHeaderSoundIcon();
        const soundToggle = document.getElementById("setting-sound-toggle");
        if (soundToggle) soundToggle.checked = soundManager.soundEnabled;
      });
      this.updateHeaderSoundIcon();
    }

    const logoBtn = document.getElementById("header-logo");
    if (logoBtn) {
      logoBtn.addEventListener("click", () => this.resetTest());
    }
  }

  updateHeaderSoundIcon() {
    const btn = document.getElementById("header-sound-btn");
    if (!btn) return;
    const isMuted = !soundManager.soundEnabled;
    btn.classList.toggle("muted", isMuted);
    const label = btn.querySelector(".btn-label");
    if (label) {
      label.textContent = isMuted ? "Muted" : "Audio";
    }
  }
}

// Instantiate on DOM load
window.addEventListener("DOMContentLoaded", () => {
  window.app = new TypePulseApp();
});
