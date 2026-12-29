// NUDGE
// Made by githugs
//
// The part every check uses. A check looks at the blocks in a post and says what
// it found. It never changes anything, panel.js does that when you press a button.
//
// CHECKS
// BLOCKS
// TEXT

window.githugsNudge = (() => {
  // ==================== CHECKS ====================

  const checks = [];

  function addCheck(check) {
    checks.push(check);
  }

  // Someone already said this one is fine
  function isSkipped(block, checkId) {
    return Boolean(block.attributes.metadata?.nudgeSkip?.includes(checkId));
  }

  // Saved with the block, so it stays skipped the next time you open the post
  function skip(block, checkId) {
    const metadata = block.attributes.metadata ?? {};
    const nudgeSkip = [...(metadata.nudgeSkip ?? []), checkId];
    return { attributes: { metadata: { ...metadata, nudgeSkip } } };
  }

  // Goes in the order you'd read the post
  function findProblems(blocks) {
    const flat = flatten(blocks);
    const order = new Map(flat.map((block, index) => [block.clientId, index]));

    return checks
      .flatMap((check) =>
        check
          .find(flat)
          .filter(({ block }) => !isSkipped(block, check.id))
          .map((problem, index) => ({
            ...problem,
            id: `${check.id}-${problem.block.clientId}-${problem.part ?? index}`,
            checkId: check.id,
          })),
      )
      .sort((a, b) => order.get(a.block.clientId) - order.get(b.block.clientId));
  }

  // ==================== BLOCKS ====================

  // Blocks can be inside of other blocks. This puts them all in one list
  function flatten(blocks) {
    return blocks.flatMap((block) => [
      block,
      ...flatten(block.innerBlocks ?? []),
    ]);
  }

  // ==================== TEXT ====================

  // Reads HTML without running it or loading anything in it
  function parse(html) {
    return new DOMParser().parseFromString(String(html ?? ""), "text/html").body;
  }

  function getText(html) {
    return parse(html).textContent.replace(/\s+/g, " ").trim();
  }

  // Makes what someone typed safe to put in HTML
  function toHtml(text) {
    const element = parse("");
    element.textContent = text;
    return element.innerHTML;
  }

  return { addCheck, findProblems, skip, parse, getText, toHtml };
})();
