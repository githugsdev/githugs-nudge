// LINKS THAT DON'T SAY WHERE THEY GO
// WCAG 2.4.4

(() => {
  const { __ } = wp.i18n;
  const { addCheck, getText, parse, toHtml } = window.githugsNudge;

  // LIST TO EDIT. Lowercase with no punctuation
  const VAGUE = new Set([
    "click",
    "click here",
    "click this",
    "click this link",
    "continue",
    "continue reading",
    "details",
    "find out more",
    "go",
    "here",
    "info",
    "learn more",
    "link",
    "more",
    "more info",
    "read more",
    "read this",
    "see more",
    "this",
    "this link",
    "this page",

    "aquí",
    "aqui",
    "clic aquí",
    "clic aqui",
    "da clic aquí",
    "enlace",
    "haz clic aquí",
    "haz clic aqui",
    "leer más",
    "leer mas",
    "más",
    "más información",
    "mas informacion",
    "saber más",
    "ver más",
    "ver mas",
  ]);

  // The blocks people write links in and where the words are
  const TEXT_BLOCKS = {
    "classic/link": "content",
    "core/heading": "content",
    "core/list-item": "content",
    "core/paragraph": "content",
    "core/preformatted": "content",
    "core/verse": "content",
  };

  function isVague(text) {
    const words = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .replace(/\s+/g, " ")
      .trim();

    return VAGUE.has(words);
  }

  function replaceLinkText(html, position, text) {
    const body = parse(html);
    const link = body.querySelectorAll("a[href]")[position];

    link.textContent = text;
    link.removeAttribute("aria-label");
    return body.innerHTML;
  }

  function describe(block, text, change) {
    return {
      block,
      quote: text,
      title: __("This link doesn't say where it goes", "githugs-nudge"),
      why: __("Some people listen to a list of just the links on a page. Yours has to make sense by itself.", "githugs-nudge"),
      ask: {
        label: __("Where does it go?", "githugs-nudge"),
        help: __("These words replace the ones in your link. Read the sentence again after.", "githugs-nudge"),
        change,
      },
    };
  }

  function findInText(block, name) {
    const html = String(block.attributes[name] ?? "");

    return [...parse(html).querySelectorAll("a[href]")].flatMap(
      (link, position) => {
        const label = link.getAttribute("aria-label") || link.textContent;

        return isVague(label)
          ? {
              ...describe(block, link.textContent.trim(), (answer) => ({
                attributes: { [name]: replaceLinkText(html, position, answer) },
              })),
              part: position,
            }
          : [];
      },
    );
  }

  function findInButton(block) {
    const { url, text } = block.attributes;
    const words = getText(text);

    return url && isVague(words)
      ? describe(block, words, (answer) => ({
          attributes: { text: toHtml(answer) },
        }))
      : [];
  }

  addCheck({
    id: "vague-links",

    find(blocks) {
      return blocks.flatMap((block) => {
        if (block.name === "core/button") {
          return findInButton(block);
        }
        return TEXT_BLOCKS[block.name]
          ? findInText(block, TEXT_BLOCKS[block.name])
          : [];
      });
    },
  });
})();
