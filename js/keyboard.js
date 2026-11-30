// TypePulse Virtual Keyboard Component - 75% Custom Mechanical Layout
class VirtualKeyboard {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.activeKeys = new Set();
    this.visible = true;

    const savedVis = localStorage.getItem("typepulse_show_keyboard");
    if (savedVis !== null) {
      this.visible = savedVis === "true";
    }

    this.render();
    this.bindEvents();
    this.updateVisibility();
  }

  getLayout() {
    return [
      // Row 1: Function row + Nav
      [
        { code: "Escape", label: "esc", width: "w-esc", type: "key-esc" },
        { code: "F1", label: "F1", type: "key-mod" },
        { code: "F2", label: "F2", type: "key-mod" },
        { code: "F3", label: "F3", type: "key-mod" },
        { code: "F4", label: "F4", type: "key-mod" },
        { code: "F5", label: "F5", type: "key-mod" },
        { code: "F6", label: "F6", type: "key-mod" },
        { code: "F7", label: "F7", type: "key-mod" },
        { code: "F8", label: "F8", type: "key-mod" },
        { code: "F9", label: "F9", type: "key-mod" },
        { code: "F10", label: "F10", type: "key-mod" },
        { code: "F11", label: "F11", type: "key-mod" },
        { code: "F12", label: "F12", type: "key-mod" },
        { code: "Delete", label: "del", width: "w-del", type: "key-mod" },
        { code: "LightToggle", label: "☼", width: "w-light", type: "key-mod" }
      ],
      // Row 2: Numbers + Backspace + PgUp
      [
        { code: "Backquote", top: "~", label: "`", type: "key-alpha" },
        { code: "Digit1", top: "!", label: "1", type: "key-alpha" },
        { code: "Digit2", top: "@", label: "2", type: "key-alpha" },
        { code: "Digit3", top: "#", label: "3", type: "key-alpha" },
        { code: "Digit4", top: "$", label: "4", type: "key-alpha" },
        { code: "Digit5", top: "%", label: "5", type: "key-alpha" },
        { code: "Digit6", top: "^", label: "6", type: "key-alpha" },
        { code: "Digit7", top: "&", label: "7", type: "key-alpha" },
        { code: "Digit8", top: "*", label: "8", type: "key-alpha" },
        { code: "Digit9", top: "(", label: "9", type: "key-alpha" },
        { code: "Digit0", top: ")", label: "0", type: "key-alpha" },
        { code: "Minus", top: "_", label: "-", type: "key-alpha" },
        { code: "Equal", top: "+", label: "=", type: "key-alpha" },
        { code: "Backspace", label: "delete", width: "w-backspace", type: "key-mod" },
        { code: "PageUp", label: "pgup", width: "w-nav", type: "key-nav" }
      ],
      // Row 3: Tab + QWERTY + PgDn
      [
        { code: "Tab", label: "tab", width: "w-tab", type: "key-mod" },
        { code: "KeyQ", label: "Q", type: "key-alpha" },
        { code: "KeyW", label: "W", type: "key-alpha" },
        { code: "KeyE", label: "E", type: "key-alpha" },
        { code: "KeyR", label: "R", type: "key-alpha" },
        { code: "KeyT", label: "T", type: "key-alpha" },
        { code: "KeyY", label: "Y", type: "key-alpha" },
        { code: "KeyU", label: "U", type: "key-alpha" },
        { code: "KeyI", label: "I", type: "key-alpha" },
        { code: "KeyO", label: "O", type: "key-alpha" },
        { code: "KeyP", label: "P", type: "key-alpha" },
        { code: "BracketLeft", top: "{", label: "[", type: "key-alpha" },
        { code: "BracketRight", top: "}", label: "]", type: "key-alpha" },
        { code: "Backslash", top: "|", label: "\\", width: "w-backslash", type: "key-alpha" },
        { code: "PageDown", label: "pgdn", width: "w-nav", type: "key-nav" }
      ],
      // Row 4: Caps + ASDF + Return + Home
      [
        { code: "CapsLock", label: "caps lock", width: "w-caps", type: "key-mod" },
        { code: "KeyA", label: "A", type: "key-alpha" },
        { code: "KeyS", label: "S", type: "key-alpha" },
        { code: "KeyD", label: "D", type: "key-alpha" },
        { code: "KeyF", label: "F", type: "key-alpha" },
        { code: "KeyG", label: "G", type: "key-alpha" },
        { code: "KeyH", label: "H", type: "key-alpha" },
        { code: "KeyJ", label: "J", type: "key-alpha" },
        { code: "KeyK", label: "K", type: "key-alpha" },
        { code: "KeyL", label: "L", type: "key-alpha" },
        { code: "Semicolon", top: ":", label: ";", type: "key-alpha" },
        { code: "Quote", top: '"', label: "'", type: "key-alpha" },
        { code: "Enter", label: "return", width: "w-enter", type: "key-mod" },
        { code: "Home", label: "home", width: "w-nav", type: "key-nav" }
      ],
      // Row 5: Shift + ZXCV + Arrows + End
      [
        { code: "ShiftLeft", label: "shift", width: "w-lshift", type: "key-mod" },
        { code: "KeyZ", label: "Z", type: "key-alpha" },
        { code: "KeyX", label: "X", type: "key-alpha" },
        { code: "KeyC", label: "C", type: "key-alpha" },
        { code: "KeyV", label: "V", type: "key-alpha" },
        { code: "KeyB", label: "B", type: "key-alpha" },
        { code: "KeyN", label: "N", type: "key-alpha" },
        { code: "KeyM", label: "M", type: "key-alpha" },
        { code: "Comma", top: "<", label: ",", type: "key-alpha" },
        { code: "Period", top: ">", label: ".", type: "key-alpha" },
        { code: "Slash", top: "?", label: "/", type: "key-alpha" },
        { code: "ShiftRight", label: "shift", width: "w-rshift", type: "key-mod" },
        { code: "ArrowUp", label: "▲", width: "w-arrow", type: "key-nav" },
        { code: "End", label: "end", width: "w-nav", type: "key-nav" }
      ],
      // Row 6: Bottom modifiers + Space + Arrows
      [
        { code: "ControlLeft", label: "ctrl", width: "w-ctrl", type: "key-mod" },
        { code: "AltLeft", label: "option", width: "w-opt", type: "key-mod" },
        { code: "MetaLeft", label: "⌘", width: "w-cmd", type: "key-mod" },
        { code: "Space", label: "", width: "w-space", type: "key-alpha key-space" },
        { code: "MetaRight", label: "⌘", width: "w-cmd", type: "key-mod" },
        { code: "Fn", label: "fn", width: "w-opt", type: "key-mod" },
        { code: "ControlRight", label: "ctrl", width: "w-ctrl", type: "key-mod" },
        { code: "ArrowLeft", label: "◀", width: "w-arrow", type: "key-nav" },
        { code: "ArrowDown", label: "▼", width: "w-arrow", type: "key-nav" },
        { code: "ArrowRight", label: "▶", width: "w-arrow", type: "key-nav" }
      ]
    ];
  }

  render() {
    if (!this.container) return;
    const layout = this.getLayout();

    let html = '<div class="vk-chassis"><div class="vk-plate">';
    for (const row of layout) {
      html += '<div class="vk-row">';
      for (const k of row) {
        const widthClass = k.width || "";
        const typeClass = k.type || "key-alpha";
        const topHtml = k.top ? `<span class="vk-key-top">${k.top}</span>` : "";
        html += `
          <div class="vk-key ${widthClass} ${typeClass}" data-code="${k.code}" id="vk-${k.code}">
            <div class="vk-keycap">
              ${topHtml}
              <span class="vk-key-label">${k.label}</span>
            </div>
          </div>
        `;
      }
      html += "</div>";
    }
    html += "</div></div>";
    this.container.innerHTML = html;
  }

  bindEvents() {
    window.addEventListener("keydown", (e) => {
      this.press(e.code);
      soundManager.playDown(e.code);
    });

    window.addEventListener("keyup", (e) => {
      this.release(e.code);
      soundManager.playUp(e.code);
    });
  }

  press(code) {
    this.activeKeys.add(code);
    const el = document.getElementById(`vk-${code}`);
    if (el) {
      el.classList.add("active");
    }
  }

  release(code) {
    this.activeKeys.delete(code);
    const el = document.getElementById(`vk-${code}`);
    if (el) {
      el.classList.remove("active");
    }
  }

  setVisible(visible) {
    this.visible = visible;
    localStorage.setItem("typepulse_show_keyboard", String(visible));
    this.updateVisibility();
  }

  updateVisibility() {
    if (this.container) {
      this.container.style.display = this.visible ? "flex" : "none";
    }
  }
}
