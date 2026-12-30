<script>
  let { rows } = $props();
</script>

<dl id="spec">
  {#each rows as [name, value, note]}
    <div class="spec-row"><dt>{name}</dt><dd>{value}{#if note}<small>{note}</small>{/if}</dd></div>
  {/each}
</dl>
