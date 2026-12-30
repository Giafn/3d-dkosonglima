<script>
  import { JOBS } from "../domain/jobs.js";
  import { ROOM_SLUGS } from "../domain/modes.js";
  import { MODE_VIEWS } from "../domain/views.js";
  import { canShare, share } from "../browser/device.js";
  import Sheet from "./Sheet.svelte";
  import { copyLink } from "./share-link.js";
  let { session } = $props();
  const name = $derived(session.nameOf(session.mode, session.view));
  const url = $derived(session.linkFor(session.mode, session.view));
  const rooms = MODE_VIEWS.indoor.filter(([view]) => ROOM_SLUGS[view]);
</script>

<Sheet id="share-sheet" label="Kirim link" opener="btn-share" onclose={() => { session.sheet = null; }}>
  {#snippet title()}Kirim {name}{/snippet}
  <div class="share-now">
    <input id="share-current-url" type="text" readonly aria-label="Link yang dikirim" value={url} />
    <div>
      <button type="button" id="btn-copy-current" onclick={() => copyLink(session, session.mode, session.view)}>Salin link</button>
      {#if canShare}<button type="button" onclick={() => share({ title: `Patokan Tukang: ${name}`, text: `Ukuran ${name}, Rumah D-05`, url })}>Kirim lewat…</button>{/if}
    </div>
  </div>
  <ul>
    {#each JOBS as job (job.mode)}
      <li><button type="button" data-copy-mode={job.mode} onclick={() => copyLink(session, job.mode)}>{job.name}<span>Salin</span></button></li>
    {/each}
  </ul>
  <h3>Satu ruangan saja</h3>
  <ul>
    {#each rooms as [view, label] (view)}
      <li><button type="button" data-copy-room={ROOM_SLUGS[view]} onclick={() => copyLink(session, "indoor", view)}>{label}<span>Salin</span></button></li>
    {/each}
  </ul>
</Sheet>
