<script>
  import { onMount } from "svelte";
  import { MOODS } from "../domain/moods.js";
  import Icon from "./Icon.svelte";

  let { session } = $props();
  let stage, viewport;

  // Bagian area 3D yang tertutup tombol, supaya model dibingkai di sisanya.
  function getInsets() {
    const box = (s) => stage.querySelector(s);
    const tools = box(".tools"), side = box(".side");
    const tw = tools.offsetWidth, th = tools.offsetHeight;
    const acts = Math.max(box(".gate-acts").offsetHeight, box(".room-acts").offsetHeight);
    return {
      t: tw > th ? th + 10 : viewport.clientHeight > 500 ? side.offsetTop + side.offsetHeight : 0,
      r: tw && tw < th ? tw + 10 : 0,
      b: acts ? acts + 10 : 0,
    };
  }

  // Three.js dimuat terpisah: daftar dan ukuran sudah bisa dibaca sebelum model siap.
  onMount(async () => {
    try {
      const { createHouseScene } = await import("../scene/house-scene.js");
      const scene = createHouseScene(viewport, {
        carUrl: `${import.meta.env.BASE_URL}spresso.glb`,
        getInsets,
        onStatus: (status) => { session.status = status; },
        onWalking: (on) => { session.walking = on; },
        onWalked: () => { session.walked = true; },
      });
      session.attach(scene);
      window.__house = { session, ...scene.debug }; // untuk QA
    } catch (err) {
      console.error(err);
      session.status = { text: "3D gagal dimuat di perangkat ini.", retry: true };
    }
  });

  const press = (direction) => (e) => {
    e.preventDefault();
    session.walkPad(direction);
  };
  const pressKey = (direction) => (e) => {
    if (e.code === "Enter" || e.code === "Space") press(direction)(e);
  };
</script>

<main class="stage" bind:this={stage}>
  <div id="viewport" role="application" aria-label="Model 3D rumah" bind:this={viewport} onpointerdown={() => { if (session.sheet === "share") session.sheet = null; }}></div>
  {#if session.status}
    <div id="webgl-overlay" role="status">
      {session.status.text}
      {#if session.status.retry}<button type="button" onclick={() => window.location.reload()}>Muat ulang 3D</button>{/if}
    </div>
  {/if}

  <div class="tools">
    <button type="button" id="btn-mood" aria-label="Waktu: {MOODS[session.mood]}. Ketuk untuk ganti" onclick={() => session.cycleMood()}><Icon name={session.mood} /><span>{MOODS[session.mood]}</span></button>
    <button type="button" id="btn-layers" aria-expanded={session.sheet === "layers"} onclick={() => session.toggleSheet("layers")}><Icon name="layers" /><span>Lapisan</span></button>
    <button type="button" id="btn-max" aria-pressed={session.maximized} onclick={() => { session.sheet = null; session.maximized = !session.maximized; }}><Icon name={session.maximized ? "min" : "max"} /><span>{session.maximized ? "Perkecil" : "Perbesar"}</span></button>
  </div>

  <div class="side" role="group" aria-label="Bagian rumah">
    <button type="button" data-side="outdoor" aria-pressed={!session.inside} onclick={() => session.openOutdoor()}>Outdoor</button>
    <button type="button" data-side="indoor" aria-pressed={session.inside} onclick={() => session.openIndoor()}>Indoor</button>
  </div>

  <div class="room-acts"><button type="button" onclick={() => session.openMode("living")}>Jalan di dalam</button></div>
  <div class="gate-acts">
    <button type="button" id="btn-swing" aria-pressed={session.gate.swing && !session.gate.slide} onclick={() => session.toggleSwing()}>{session.gate.swing && !session.gate.slide ? "Tutup" : "Buka"} pintu kecil</button>
    <button type="button" id="btn-gate" aria-pressed={session.gate.slide} onclick={() => session.toggleGate()}>{session.gate.slide ? "Tutup" : "Buka"} semua</button>
  </div>

  <div class="mouse-hint orbit">Tarik: putar · Klik kanan + tarik: geser · Scroll: zoom</div>
  <div class="mouse-hint foot">Tarik: menoleh · Klik lantai atau W A S D: jalan</div>
  <p class="walk-hint">Geser untuk menoleh. Ketuk lantai untuk jalan ke sana.</p>
  <div class="walk-pad">
    {#each [[-1, "down", "Mundur"], [1, "up", "Maju"]] as [direction, icon, label]}
      <button
        type="button" data-walk={direction}
        onpointerdown={press(direction)} onpointerup={press(0)} onpointercancel={press(0)} onpointerleave={press(0)}
        onkeydown={pressKey(direction)} onkeyup={press(0)} onblur={press(0)} oncontextmenu={(e) => e.preventDefault()}
      ><Icon name={icon} />{label}</button>
    {/each}
  </div>
</main>
