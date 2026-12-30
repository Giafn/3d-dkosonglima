import { MODES, ROOM_SLUGS, modeFromSlug, roomFromSlug } from "../domain/modes.js";

// Alamat halaman: ?mode=tembok, atau ?ruang=dapur untuk satu ruangan. Bentuk lama #mode=tembok dan #tembok tetap dibaca.
export const navigation = {
  // { mode, view } atau null kalau di daftar. `view` hanya diisi oleh link ruangan.
  current() {
    const query = new URLSearchParams(window.location.search);
    const view = roomFromSlug(query.get("ruang"));
    if (view) return { mode: "indoor", view };
    const hash = window.location.hash.slice(1);
    const mode = modeFromSlug(query.get("mode")) ?? modeFromSlug(hash) ?? modeFromSlug(new URLSearchParams(hash).get("mode"));
    return mode && { mode };
  },
  urlFor(mode, view) {
    const url = new URL(window.location.href);
    const room = mode === "indoor" && ROOM_SLUGS[view];
    url.searchParams.delete(room ? "mode" : "ruang");
    url.searchParams.set(room ? "ruang" : "mode", room || MODES[mode].slug);
    url.hash = "";
    return url.toString();
  },
  // Dari daftar ke pekerjaan menambah riwayat, supaya tombol Back di HP kembali ke daftar, bukan keluar.
  open(mode, view, fromHome) {
    if (fromHome) window.history.pushState({ fromHome: true }, "", this.urlFor(mode, view));
    else window.history.replaceState(window.history.state, "", this.urlFor(mode, view));
  },
  // true = browser mundur sendiri dan `onChange` akan dipanggil.
  backToHome() {
    if (window.history.state?.fromHome) {
      window.history.back();
      return true;
    }
    window.history.replaceState(null, "", window.location.pathname);
    return false;
  },
  onChange(handler) { window.addEventListener("popstate", () => handler(this.current())); },
};
