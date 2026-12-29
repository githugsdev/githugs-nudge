// HEADINGS THAT SKIP A LEVEL
// WCAG 1.3.1

(() => {
  const { __, sprintf } = wp.i18n;
  const { addCheck, getText } = window.githugsNudge;

  // The title of your post is the Heading 1. Some sites start their posts with a Heading 3
  // and that's a style, so a post can start with either one
  const LOWEST_START = 3;

  addCheck({
    id: "heading-order",

    find(blocks) {
      const problems = [];
      let previous;

      for (const block of blocks) {
        if (block.name !== "core/heading") {
          continue;
        }

        const level = block.attributes.level ?? 2;
        const expected = previous ? previous + 1 : 2;
        const lowest = previous ? expected : LOWEST_START;

        if (level > lowest) {
          problems.push({
            block,
            quote: getText(block.attributes.content),
            title: sprintf(
              /* translators: 1: heading level it should be. 2: heading level it is. */
              __("This skips Heading %1$d and goes to Heading %2$d", "githugs-nudge"),
              expected,
              level,
            ),
            why: __("Headings work like an outline. When one is missing it sounds like part of the page is gone.", "githugs-nudge"),
            fix: {
              /* translators: %d: heading level, like 2 or 3. */
              label: sprintf(__("Make it a Heading %d", "githugs-nudge"), expected),
              change: () => ({ attributes: { level: expected } }),
            },
          });
        }

        previous = level;
      }

      return problems;
    },
  });
})();
