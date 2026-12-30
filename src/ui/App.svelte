<script>
  import { fullscreen } from "../browser/device.js";
  import IconSprite from "./IconSprite.svelte";
  import TopBar from "./TopBar.svelte";
  import Stage from "./Stage.svelte";
  import ViewStrip from "./ViewStrip.svelte";
  import JobList from "./JobList.svelte";
  import SpecList from "./SpecList.svelte";
  import JobNav from "./JobNav.svelte";
  import LayerSheet from "./LayerSheet.svelte";
  import ShareSheet from "./ShareSheet.svelte";

  let { session } = $props();
  let panel;

  $effect(() => { fullscreen.set(session.maximized); });
  fullscreen.onChange(() => { if (!fullscreen.active) session.maximized = false; });

  $effect(() => {
    session.spec;
    session.home;
    panel.scrollTop = 0;
  });
</script>

<svelte:window onkeydown={(e) => { if (e.key === "Escape") session.sheet = null; }} />

<IconSprite />
<div class="flow-guard"></div>
<div
  class={["app", { "home-open": session.home, "stage-max": session.maximized, walking: session.walking, walked: session.walked }]}
  data-mode={session.mode} data-room={session.room}
>
  <TopBar {session} />
  <Stage {session} />
  <ViewStrip {session} />
  <section class="panel" aria-label="Pekerjaan dan ukuran" bind:this={panel}>
    {#if session.home}<JobList {session} />{:else}<SpecList rows={session.spec.rows} />{/if}
  </section>
  <JobNav {session} />
  {#if session.sheet === "layers"}<LayerSheet {session} />{:else if session.sheet === "share"}<ShareSheet {session} />{/if}
  <div id="copy-toast" class={{ show: session.toast }} role="status" aria-live="polite">{session.toast}</div>
</div>
