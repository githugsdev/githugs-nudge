// BOLD TEXT PRETENDING TO BE A HEADING
// WCAG 1.3.1

(() => {
  const { __, sprintf } = wp.i18n;
  const { addCheck, findAll, getText, skip, swapTag } = window.githugsNudge;

  const BOLD = "strong, b";
  const MOST_WORDS = 10;
  const ENDS_LIKE_A_SENTENCE = /[.!,;:…]["'”’)]?$/;

  function isAllBold(paragraph) {
    const boldText = [...paragraph.querySelectorAll(BOLD)]
      .filter((element) => !element.parentElement.closest(BOLD))
      .map(({ textContent }) => textContent)
      .join("");

    return boldText.trim() === paragraph.textContent.trim();
  }

  function looksLikeHeading(paragraph) {
    const text = getText(paragraph);

    return (
      text !== "" &&
      text.split(" ").length <= MOST_WORDS &&
      !ENDS_LIKE_A_SENTENCE.test(text) &&
      isAllBold(paragraph) &&
      // Bold text in a quote is usually a name
      !paragraph.closest("blockquote") &&
      // A bold line with a link in it is usually a related story
      !paragraph.querySelector("a[href]")
    );
  }

  // A heading always has something under it
  function isLast(post, paragraph) {
    const last = findAll(post, "*")
      .filter((element) => element.matches("img, iframe") || getText(element))
      .at(-1);

    return paragraph.contains(last);
  }

  function makeHeading(paragraph, level) {
    const heading = swapTag(paragraph, `h${level}`);

    for (const element of heading.querySelectorAll(BOLD)) {
      element.replaceWith(...element.childNodes);
    }
  }

  function describe(paragraph, level) {
    return {
      element: paragraph,
      quote: getText(paragraph),
      title: __(
        "This looks like a heading but it's only bold",
        "githugs-nudge",
      ),
      why: __(
        "Screen readers let people jump from heading to heading. Bold text gets skipped.",
        "githugs-nudge",
      ),
      fix: {
        /* translators: %d: heading level, like 2 or 3. */
        label: sprintf(__("Make it a Heading %d", "githugs-nudge"), level),
        change: () => makeHeading(paragraph, level),
      },
      choice: {
        label: __("Leave it bold", "githugs-nudge"),
        change: () => skip(paragraph, "fake-headings"),
      },
    };
  }

  addCheck({
    id: "fake-headings",

    find(post) {
      const problems = [];
      const [firstHeading] = findAll(post, "h1, h2, h3, h4, h5, h6");

      // Matches the headings you already have
      let level = firstHeading?.localName === "h3" ? 3 : 2;

      for (const element of findAll(post, "h1, h2, h3, h4, h5, h6, p")) {
        if (element.localName !== "p") {
          level = Math.max(Number(element.localName[1]), 2);
        } else if (looksLikeHeading(element) && !isLast(post, element)) {
          problems.push(describe(element, level));
        }
      }
      return problems;
    },
  });
})();
