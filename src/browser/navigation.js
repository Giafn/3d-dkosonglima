import { MODES, modeFromSlug } from "../domain/modes.js";

// Alamat halaman: ?mode=tembok. Bentuk lama #mode=tembok dan #tembok tetap dibaca.
export const navigation = {
  current() {
    const hash = window.location.hash.slice(1);
    return modeFromSlug(new URLSearchParams(window.location.search).get("mode"))
      ?? modeFromSlug(hash)
      ?? modeFromSlug(new URLSearchParams(hash).get("mode"));
  },
  urlFor(mode) {
    const url = new URL(window.location.href);
    url.searchParams.set("mode", MODES[mode].slug);
    url.hash = "";
    return url.toString();
  },
  // Dari daftar ke pekerjaan menambah riwayat, supaya tombol Back di HP kembali ke daftar, bukan keluar.
  open(mode, fromHome) {
    if (fromHome) window.history.pushState({ fromHome: true }, "", this.urlFor(mode));
    else window.history.replaceState(window.history.state, "", this.urlFor(mode));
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
