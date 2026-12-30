function fallbackCopy(text) {
  const area = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
  area.style.cssText = "position:fixed;left:-9999px";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    fallbackCopy(text);
  }
}

export const canShare = typeof navigator.share === "function";
export const share = (data) => navigator.share(data).catch(() => {});

// Safari iPhone tidak mendukung layar penuh; tampilan tetap diperbesar lewat CSS.
export const fullscreen = {
  get active() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  set(on) {
    if (on === this.active) return;
    const el = document.documentElement;
    const call = on ? el.requestFullscreen ?? el.webkitRequestFullscreen : document.exitFullscreen ?? document.webkitExitFullscreen;
    try { call?.call(on ? el : document)?.catch?.(() => {}); } catch { /* ditolak browser */ }
  },
  onChange(handler) {
    for (const ev of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(ev, handler);
  },
};
