// EMBEDS WITH NO NAME
// WCAG 4.1.2
//
// WordPress names the embeds it makes by itself. The ones you paste into a
// Custom HTML block don't get a name unless you add it.

(() => {
  const { __ } = wp.i18n;
  const { addCheck, parse } = window.githugsNudge;

  const IFRAME_TAG = /<iframe\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
  const TITLE = /\s+title\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i;

  function escapeQuotes(text) {
    return text
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;");
  }

  // Only touches the one tag so the rest of your code stays how you pasted it
  function addTitle(html, position, title) {
    let current = -1;

    return html.replace(IFRAME_TAG, (tag) => {
      current += 1;
      return current === position
        ? tag
            .replace(TITLE, "")
            .replace(/^<iframe/i, () => `<iframe title="${escapeQuotes(title)}"`)
        : tag;
    });
  }

  function getSiteName(tag) {
    const src = parse(tag).querySelector("iframe")?.getAttribute("src") ?? "";

    try {
      return new URL(src, "https://example.com").hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  function hasTitle(tag) {
    return Boolean(
      parse(tag).querySelector("iframe")?.getAttribute("title")?.trim(),
    );
  }

  // WordPress 7.1 keeps the code in pieces with a null where another block goes.
  // Older ones keep it all in one attribute
  function getPieces({ attributes, innerContent }) {
    return innerContent ?? [String(attributes.content ?? "")];
  }

  function changePiece(block, index, html) {
    return block.innerContent
      ? { innerContent: block.innerContent.with(index, html) }
      : { attributes: { content: html } };
  }

  function findInPiece(block, html, index) {
    return (html?.match(IFRAME_TAG) ?? []).flatMap((tag, position) =>
      hasTitle(tag)
        ? []
        : {
            block,
            part: `${index}-${position}`,
            quote: getSiteName(tag),
            title: __("This embed needs a name", "githugs-nudge"),
            why: __("Without one a screen reader only says \"frame\" and people have to guess what's in it.", "githugs-nudge"),
            ask: {
              label: __("What is it?", "githugs-nudge"),
              help: __("Something like \"Video of the city council meeting\".", "githugs-nudge"),
              change: (answer) =>
                changePiece(block, index, addTitle(html, position, answer)),
            },
          },
    );
  }

  addCheck({
    id: "embed-titles",

    find(blocks) {
      return blocks
        .filter(({ name }) => name === "core/html")
        .flatMap((block) =>
          getPieces(block).flatMap((html, index) =>
            findInPiece(block, html, index),
          ),
        );
    },
  });
})();
