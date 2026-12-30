<script>
  let { session } = $props();
  let strip;

  // Tombol yang aktif selalu terlihat di tengah pita.
  $effect(() => {
    session.views;
    const btn = strip.querySelector(`[data-preset="${session.view}"]`);
    if (btn) strip.scrollLeft = btn.offsetLeft - (strip.clientWidth - btn.offsetWidth) / 2;
  });
</script>

<div class="views">
  <div id="views" role="group" aria-label="Sudut pandang" bind:this={strip}>
    {#each session.views as [id, label] (id)}
      <button type="button" data-preset={id} aria-pressed={id === session.view} onclick={() => session.setView(id)}>{label}</button>
    {/each}
  </div>
</div>
