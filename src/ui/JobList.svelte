<script>
  import { JOBS } from "../domain/jobs.js";
  import Icon from "./Icon.svelte";
  import { copyLink } from "./share-link.js";
  let { session } = $props();
</script>

<div id="home-screen">
  <p>Pilih pekerjaan untuk melihat ukurannya.</p>
  <ul>
    {#each JOBS as job (job.mode)}
      <li class="job">
        <button type="button" data-work-mode={job.mode} onclick={() => session.openMode(job.mode)}><Icon name={job.icon} /><div><b>{job.name}</b><span>{job.summary}</span></div></button>
        <button type="button" aria-label="Salin link {job.name}" onclick={() => copyLink(session, job.mode)}><Icon name="link" /></button>
      </li>
    {/each}
  </ul>
</div>
