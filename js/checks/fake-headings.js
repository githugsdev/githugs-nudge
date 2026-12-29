// BOLD TEXT PRETENDING TO BE A HEADING
// WCAG 1.3.1

(() => {
  const { __, sprintf } = wp.i18n;
  const { addCheck, getText, parse, skip } = window.githugsNudge;

  const MOST_WORDS = 10;
  const ENDS_LIKE_A_SENTENCE = /[.!,;:…]["'”’)]?$/;

  function isAllBold(html) {
    const body = parse(html);
    const bold = [...body.querySelectorAll("strong, b")];
    const boldText = bold
      .filter((element) => !element.parentElement.closest("strong, b"))
      .map(({ textContent }) => textContent)
      .join("");

    return boldText.trim() !== "" && boldText.trim() === body.textContent.trim();
  }

  function removeBold(html) {
    const body = parse(html);

    for (const element of body.querySelectorAll("strong, b")) {
      element.replaceWith(...element.childNodes);
    }
    return body.innerHTML.trim();
  }

  // A bold line with a link in it is usually a related story
  function hasLink(html) {
    return parse(html).querySelector("a[href]") !== null;
  }

  function looksLikeHeading({ name, attributes }) {
    if (
      name !== "core/paragraph" ||
      !isAllBold(attributes.content) ||
      hasLink(attributes.content)
    ) {
      return false;
    }

    const text = getText(attributes.content);
    return (
      text.split(" ").length <= MOST_WORDS && !ENDS_LIKE_A_SENTENCE.test(text)
    );
  }

  // Matches the headings you already have
  function getFirstLevel(blocks) {
    const first = blocks.find(({ name }) => name === "core/heading");
    return first?.attributes.level === 3 ? 3 : 2;
  }

  // Bold text in a quote is usually a name
  function getQuoted(blocks) {
    return new Set(
      blocks
        .filter(({ name }) => name === "core/quote")
        .flatMap(({ innerBlocks }) => innerBlocks),
    );
  }

  addCheck({
    id: "fake-headings",

    find(blocks) {
      const problems = [];
      const quoted = getQuoted(blocks);
      const lastBlock = blocks.at(-1);
      let level = getFirstLevel(blocks);

      for (const block of blocks) {
        if (block.name === "core/heading") {
          level = Math.max(block.attributes.level ?? 2, 2);
        } else if (
          // A heading always has something under it
          block !== lastBlock &&
          !quoted.has(block) &&
          looksLikeHeading(block)
        ) {
          const headingLevel = level;

          problems.push({
            block,
            quote: getText(block.attributes.content),
            title: __("This looks like a heading but it's only bold", "githugs-nudge"),
            why: __("Screen readers let people jump from heading to heading. Bold text gets skipped.", "githugs-nudge"),
            fix: {
              /* translators: %d: heading level, like 2 or 3. */
              label: sprintf(__("Make it a Heading %d", "githugs-nudge"), headingLevel),
              change: () => ({
                replaceWith: {
                  name: "core/heading",
                  attributes: {
                    level: headingLevel,
                    content: removeBold(block.attributes.content),
                  },
                },
              }),
            },
            choice: {
              label: __("Leave it bold", "githugs-nudge"),
              change: () => skip(block, "fake-headings"),
            },
          });
        }
      }

      return problems;
    },
  });
})();
