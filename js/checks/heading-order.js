// HEADINGS THAT SKIP A LEVEL
// WCAG 1.3.1

(() => {
  const { __, sprintf } = wp.i18n;
  const { addCheck, getText } = window.githugsNudge;

  // The title of your post is the Heading 1
  const TITLE_LEVEL = 1;

  addCheck({
    id: "heading-order",

    find(blocks) {
      const problems = [];
      let previous = TITLE_LEVEL;

      for (const block of blocks) {
        if (block.name !== "core/heading") {
          continue;
        }

        const level = block.attributes.level ?? 2;
        const expected = previous + 1;

        if (level > expected) {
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
