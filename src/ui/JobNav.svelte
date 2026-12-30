<script>
  import { JOBS } from "../domain/jobs.js";
  import Icon from "./Icon.svelte";
  let { session } = $props();
</script>

<nav class="jobs" aria-label="Pekerjaan">
  {#each JOBS.filter((j) => j.tab) as job (job.mode)}
    <button type="button" data-work-mode={job.mode} aria-current={job.mode === session.mode ? "page" : undefined} onclick={() => session.openMode(job.mode)}><Icon name={job.icon} />{job.tab}</button>
  {/each}
</nav>
