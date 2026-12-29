// LINKS THAT DON'T SAY WHERE THEY GO
// WCAG 2.4.4

(() => {
  const { __ } = wp.i18n;
  const { addCheck, findAll, getText } = window.githugsNudge;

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

  function isVague(text) {
    const words = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .replace(/\s+/g, " ")
      .trim();

    return VAGUE.has(words);
  }

  // A link can have a photo in it too, so that stays
  function changeText(link, answer) {
    link.replaceChildren(...link.querySelectorAll("img"), answer);
    link.removeAttribute("aria-label");
  }

  function checkLink(link) {
    const text = getText(link);

    if (text === "" || !isVague(link.getAttribute("aria-label") || text)) {
      return [];
    }

    return {
      element: link,
      quote: text,
      title: __("This link doesn't say where it goes", "githugs-nudge"),
      why: __(
        "Some people listen to a list of just the links on a page. Yours has to make sense by itself.",
        "githugs-nudge",
      ),
      ask: {
        label: __("Where does it go?", "githugs-nudge"),
        help: __(
          "These words replace the ones in your link. Read the sentence again after.",
          "githugs-nudge",
        ),
        change: (answer) => changeText(link, answer),
      },
    };
  }

  addCheck({
    id: "vague-links",
    find: (post) => findAll(post, "a[href]").flatMap(checkLink),
  });
})();
