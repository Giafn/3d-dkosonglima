<script>
  import Sheet from "./Sheet.svelte";
  let { session } = $props();
  const LAYERS = [["table", "Meja outdoor"], ["gate", "Pagar depan"], ["canopy", "Kanopi Alderon"], ["car", "Mobil S-Presso"], ["furniture", "Perabot dan orang"]];
  // Di mode Indoor hanya perabot yang ada artinya.
  const visible = $derived(session.mode === "indoor" ? LAYERS.slice(-1) : LAYERS);
</script>

<Sheet id="layer-sheet" label="Lapisan" opener="btn-layers" onclose={() => { session.sheet = null; }}>
  {#snippet title()}Lapisan{/snippet}
  {#snippet actions()}<button type="button" id="btn-reset-cam" onclick={() => session.reset()}>Reset</button>{/snippet}
  {#if session.mode !== "indoor"}
    <label class={["toggle", { "dim-disabled": !session.dimsAvailable }]}>
      <span>Garis ukuran<small>Pilih satu pekerjaan dulu</small></span>
      <input id="chk-dims" type="checkbox" disabled={!session.dimsAvailable} checked={session.dims} onchange={(e) => session.setDims(e.currentTarget.checked)} />
    </label>
  {/if}
  {#each visible as [id, label] (id)}
    <label class="toggle"><span>{label}</span><input id="chk-{id}" type="checkbox" checked={session.layers[id]} onchange={(e) => session.setLayer(id, e.currentTarget.checked)} /></label>
  {/each}
</Sheet>
