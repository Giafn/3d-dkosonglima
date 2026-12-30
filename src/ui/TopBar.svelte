<script>
  import Icon from "./Icon.svelte";
  let { session } = $props();
</script>

<header class="bar">
  <button type="button" id="btn-home" aria-label="Kembali ke daftar pekerjaan" onclick={() => session.goHome()}><Icon name="back" /></button>
  <h1 id="page-title">{session.title}</h1>
  <button type="button" id="btn-share" aria-expanded={session.sheet === "share"} onclick={() => session.toggleSheet("share")}><Icon name="share" />Kirim</button>
</header>
