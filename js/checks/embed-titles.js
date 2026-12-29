// EMBEDS WITH NO NAME
// WCAG 4.1.2
//
// WordPress names the embeds it makes by itself. The ones you paste in don't get
// a name unless you add it

(() => {
  const { __ } = wp.i18n;
  const { addCheck, findAll } = window.githugsNudge;

  // The Visual tab puts your embed inside of its own box and keeps the real
  // values in data-mce-p-
  const EMBED = 'iframe, [data-mce-object="iframe"]';
  const SAVED = "data-mce-p-";

  function getValue(embed, name) {
    return (
      embed.getAttribute(`${SAVED}${name}`) ?? embed.getAttribute(name) ?? ""
    );
  }

  function getSiteName(embed) {
    try {
      const { hostname } = new URL(
        getValue(embed, "src"),
        "https://example.com",
      );
      return hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  function addName(embed, answer) {
    if (embed.matches("iframe")) {
      embed.title = answer;
      return;
    }
    embed.setAttribute(`${SAVED}title`, answer);
    embed.querySelector("iframe")?.setAttribute("title", answer);
  }

  function describe(embed) {
    return {
      element: embed,
      quote: getSiteName(embed),
      title: __("This embed needs a name", "githugs-nudge"),
      why: __(
        'Without one a screen reader only says "frame" and people have to guess what\'s in it.',
        "githugs-nudge",
      ),
      ask: {
        label: __("What is it?", "githugs-nudge"),
        help: __(
          'Something like "Video of the city council meeting".',
          "githugs-nudge",
        ),
        change: (answer) => addName(embed, answer),
      },
    };
  }

  addCheck({
    id: "embed-titles",
    find: (post) =>
      findAll(post, EMBED)
        .filter((embed) => getValue(embed, "title").trim() === "")
        .map(describe),
  });
})();
