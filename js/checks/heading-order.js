// HEADINGS THAT SKIP A LEVEL
// WCAG 1.3.1

(() => {
  const { __, sprintf } = wp.i18n;
  const { addCheck, findAll, getText, swapTag } = window.githugsNudge;

  // The title of your post is the Heading 1. Some sites start their posts with a Heading 3
  // and that's a style, so a post can start with either one
  const FIRST_LEVEL = 2;
  const LOWEST_START = 3;

  function describe(heading, level, expected) {
    return {
      element: heading,
      quote: getText(heading),
      title: sprintf(
        /* translators: 1: heading level it should be. 2: heading level it is. */
        __("This skips Heading %1$d and goes to Heading %2$d", "githugs-nudge"),
        expected,
        level,
      ),
      why: __(
        "Headings work like an outline. When one is missing it sounds like part of the page is gone.",
        "githugs-nudge",
      ),
      fix: {
        /* translators: %d: heading level, like 2 or 3. */
        label: sprintf(__("Make it a Heading %d", "githugs-nudge"), expected),
        change: () => swapTag(heading, `h${expected}`),
      },
    };
  }

  addCheck({
    id: "heading-order",

    find(post) {
      const problems = [];
      let previous;

      for (const heading of findAll(post, "h1, h2, h3, h4, h5, h6")) {
        if (getText(heading) === "") {
          continue;
        }

        const level = Number(heading.localName[1]);
        const expected = previous ? previous + 1 : FIRST_LEVEL;
        const lowest = previous ? expected : LOWEST_START;

        if (level > lowest) {
          problems.push(describe(heading, level, expected));
        }
        previous = level;
      }
      return problems;
    },
  });
})();
