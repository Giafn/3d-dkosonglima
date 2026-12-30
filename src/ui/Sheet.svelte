<script>
  import { onMount } from "svelte";
  import Icon from "./Icon.svelte";
  // Lembar geser. Fokus masuk ke tombol tutup, lalu kembali ke tombol pembuka (`opener`).
  let { id, label, opener, onclose, title, actions, children } = $props();
  let close;

  onMount(() => {
    close.focus({ preventScroll: true });
    return () => document.getElementById(opener)?.focus({ preventScroll: true });
  });
</script>

<aside {id} class="sheet open" aria-label={label}>
  <header>
    <h2>{@render title()}</h2>
    {@render actions?.()}
    <button type="button" data-close-sheet aria-label="Tutup" bind:this={close} onclick={onclose}><Icon name="close" /></button>
  </header>
  {@render children()}
</aside>
