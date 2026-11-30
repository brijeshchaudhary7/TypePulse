# TypePulse

A modern, responsive online typing speed test with realistic mechanical keyboard audio, customizable color themes, interactive virtual keyboard, and in-depth performance analytics.

Built entirely using **HTML5, CSS3, and JavaScript**.

---

## ✨ Features

- **Test Modes**:
  - **Time**: 15s, 30s, 60s, 120s timed typing challenges
  - **Words**: 10, 25, 50, 100 word count benchmarks
  - **Quotes**: Short, medium, and long quotes with author attribution
  - **Zen**: Freestyle distraction-free typing mode with manual test completion
- **Punctuation & Number Modifiers**: Toggle punctuation and numbers on and off dynamically.
- **Realistic Mechanical Keyboard Sounds**: High-fidelity per-key mechanical switch audio feedback powered by the Web Audio API with volume control and mute toggle.
- **Interactive Virtual Keyboard**: On-screen keyboard highlighting physical and on-screen keystrokes in real time (toggleable in Settings).
- **Custom Color Themes**:
  - **Emerald** (Default)
  - **Cyan**
  - **Coral**
  - **Violet**
  - **Amber**
  - **Light**
- **Typing Fonts**: Switch dynamically between JetBrains Mono, Fira Code, Geist Mono, Inter, Roboto Mono, and Courier Prime.
- **Detailed Results & Analytics**:
  - Net WPM & Raw WPM
  - Accuracy percentage
  - Character breakdown (Correct / Incorrect / Extra)
  - Consistency percentage
  - Interactive Canvas chart showing WPM progression over time
  - Personal Best tracking stored locally
- **Pure Client-Side**: Works offline and directly by opening `index.html` in any browser.

---

## 🛠 Tech Stack

- **HTML5**: Semantic, accessible markup structure.
- **CSS3**: Custom properties (CSS variables), Flexbox, CSS Grid, smooth transitions, and responsive design.
- **JavaScript (ES6+)**: Vanilla JavaScript engine managing typing calculations, Web Audio API, Canvas rendering, and state management without external frameworks or runtime dependencies.

---

## 🚀 Getting Started

You can run this project in two ways:

### 1. Direct Browser Open (No installation needed)
Simply open `index.html` directly in your favorite modern web browser (Chrome, Edge, Firefox, Safari).

### 2. Local Web Server
You can also run any lightweight static server:

```bash
# Using npx serve
npx serve .

# Or using Python 3
python -m http.server 3000
```

Then visit `http://localhost:3000` in your browser.

---

## 📂 Project Structure

```
├── css/
│   └── style.css            # Modern styling, theme tokens, and animations
├── js/
│   ├── sound-data.js        # Mechanical audio sprite timings
│   ├── words-data.js        # 1,000 word dictionary & curated quotes
│   ├── sound.js             # Web Audio API sound engine
│   ├── keyboard.js          # Interactive virtual keyboard component
│   ├── chart.js             # HTML5 Canvas WPM progression chart
│   └── app.js               # Main typing test engine and UI controller
├── sounds/
│   ├── sound.ogg            # Mechanical keyboard audio sprite
│   └── fahhhhh.mp3          # Error audio feedback
├── data/
│   ├── quotes.json          # Curated quotes database
│   ├── english.json         # Top English words
│   └── english_1k.json      # 1,000 English words pool
├── index.html               # Main application entry point
├── package.json             # Project metadata & start script
├── LICENSE                  # Apache 2.0 License
└── README.md                # Project documentation
```

---

## 👤 Author

**Brijesh Chaudhary**
