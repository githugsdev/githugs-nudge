// NUDGE
// Made by githugs
//
// The part every check uses. A check looks at your post and says what it found
// It never changes anything until you press a button
//
// DECLARATIONS
// CHECKS
// READING THE POST
// CHANGING THE POST

window.githugsNudge = (() => {
  // ==================== DECLARATIONS ====================

  const checks = [];

  // Things the editor adds for itself. They never make it into your post
  const EDITOR_ONLY = [
    ".wpview",
    ".mce-wp-more",
    ".mce-wp-nextpage",
    '[data-mce-object]:not([data-mce-object="iframe"])',
    '[data-mce-object="iframe"] > *',
    "[data-mce-bogus]",
    "[data-wp-preserve]",
    "script",
    "style",
  ].join();

  // ==================== CHECKS ====================

  function addCheck(check) {
    checks.push(check);
  }

  // Goes in the order you'd read the post
  function findProblems(post) {
    return checks
      .flatMap(({ id, find }) =>
        find(post)
          .filter(({ element }) => !isSkipped(element, id))
          .map((problem) => ({ ...problem, checkId: id })),
      )
      .sort((a, b) => comparePlaces(a.element, b.element));
  }

  function comparePlaces(a, b) {
    if (a === b) {
      return 0;
    }

    const isBefore =
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
    return isBefore ? -1 : 1;
  }

  // ==================== READING THE POST ====================

  function findAll(post, selector) {
    return [...post.querySelectorAll(selector)].filter(
      (element) => !element.closest(EDITOR_ONLY),
    );
  }

  function getText(element) {
    return element.textContent.replace(/\s+/g, " ").trim();
  }

  // Reads HTML without running it or loading anything in it
  function parse(html) {
    return new DOMParser().parseFromString(html, "text/html").body;
  }

  // ==================== CHANGING THE POST ====================

  // You can't rename a tag, so this makes a new one and moves everything over
  function swapTag(element, tag) {
    const swapped = element.ownerDocument.createElement(tag);

    for (const { name, value } of element.attributes) {
      swapped.setAttribute(name, value);
    }
    swapped.append(...element.childNodes);
    element.replaceWith(swapped);
    return swapped;
  }

  function getSkipped(element) {
    return element.dataset.nudgeSkip?.split(" ") ?? [];
  }

  // Someone already said this one is fine
  function isSkipped(element, checkId) {
    return getSkipped(element).includes(checkId);
  }

  // Saved in the post, so it stays skipped the next time you open it
  function skip(element, checkId) {
    element.dataset.nudgeSkip = [...getSkipped(element), checkId].join(" ");
  }

  return { addCheck, findAll, findProblems, getText, parse, skip, swapTag };
})();
