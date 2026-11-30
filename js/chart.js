// TypePulse Results Chart
class WpmChart {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
  }

  draw(history) {
    if (!this.canvas || !this.ctx || !history || history.length < 2) return;

    const ctx = this.ctx;
    const canvas = this.canvas;

    // Retina / High-DPI support
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 600;
    const height = rect.height || 180;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const padding = { top: 20, right: 30, bottom: 30, left: 40 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    // Determine max WPM
    let maxWpm = Math.max(...history.map((h) => h.wpm), 40);
    maxWpm = Math.ceil((maxWpm + 10) / 10) * 10;
    const minWpm = 0;

    const maxSec = Math.max(...history.map((h) => h.second), 1);

    // Get Accent Color from CSS
    const style = getComputedStyle(document.documentElement);
    const accentColor = style.getPropertyValue("--primary").trim() || "#10b981";
    const gridColor = "rgba(255, 255, 255, 0.08)";
    const textColor = "rgba(255, 255, 255, 0.4)";

    // Draw Grid Lines (Y-axis)
    ctx.font = "10px JetBrains Mono, monospace";
    ctx.fillStyle = textColor;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    const ySteps = 4;
    for (let i = 0; i <= ySteps; i++) {
      const val = Math.round(minWpm + (maxWpm - minWpm) * (i / ySteps));
      const y = padding.top + chartH - (i / ySteps) * chartH;

      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      ctx.fillText(String(val), padding.left - 8, y);
    }

    // Coordinates mapping
    const getX = (sec) => padding.left + (sec / maxSec) * chartW;
    const getY = (wpm) => padding.top + chartH - ((wpm - minWpm) / (maxWpm - minWpm)) * chartH;

    // Draw area fill
    const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    grad.addColorStop(0, accentColor.replace(")", ", 0.25)").replace("rgb", "rgba"));
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.beginPath();
    ctx.moveTo(getX(history[0].second), getY(history[0].wpm));
    for (let i = 1; i < history.length; i++) {
      const prev = history[i - 1];
      const curr = history[i];
      const cx = (getX(prev.second) + getX(curr.second)) / 2;
      ctx.bezierCurveTo(cx, getY(prev.wpm), cx, getY(curr.wpm), getX(curr.second), getY(curr.wpm));
    }
    ctx.lineTo(getX(history[history.length - 1].second), padding.top + chartH);
    ctx.lineTo(getX(history[0].second), padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Draw main line
    ctx.beginPath();
    ctx.moveTo(getX(history[0].second), getY(history[0].wpm));
    for (let i = 1; i < history.length; i++) {
      const prev = history[i - 1];
      const curr = history[i];
      const cx = (getX(prev.second) + getX(curr.second)) / 2;
      ctx.bezierCurveTo(cx, getY(prev.wpm), cx, getY(curr.wpm), getX(curr.second), getY(curr.wpm));
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Draw data points
    ctx.fillStyle = accentColor;
    for (const pt of history) {
      const x = getX(pt.second);
      const y = getY(pt.wpm);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // X-axis labels
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const xStep = Math.max(1, Math.floor(maxSec / 6));
    for (let sec = 0; sec <= maxSec; sec += xStep) {
      const x = getX(sec);
      ctx.fillText(`${sec}s`, x, padding.top + chartH + 8);
    }
  }
}
