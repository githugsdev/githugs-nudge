// PHOTOS WITH NO DESCRIPTION
// WCAG 1.1.1

(() => {
  const { __ } = wp.i18n;
  const { addCheck, findAll } = window.githugsNudge;

  const FILE_ENDING = /\.(avif|gif|heic|jpe?g|png|svg|webp)$/i;
  const CAMERA_NAME =
    /^(dsc|dscn|img|image|photo|pxl|screenshot|untitled)[\s_-]*\d*$/i;

  function getFileName(url) {
    const file = url.split(/[?#]/)[0].split("/").pop();
    return file.replace(FILE_ENDING, "").toLowerCase();
  }

  function isFileName(alt, url) {
    return (
      FILE_ENDING.test(alt) ||
      CAMERA_NAME.test(alt) ||
      (/[_-]|\d{3}/.test(alt) && alt.toLowerCase() === getFileName(url))
    );
  }

  function isDecoration(photo) {
    return ["none", "presentation"].includes(photo.getAttribute("role"));
  }

  function describe(photo, answer) {
    photo.setAttribute("alt", answer);
    photo.removeAttribute("role");
  }

  function markAsDecoration(photo) {
    photo.setAttribute("alt", "");
    photo.setAttribute("role", "presentation");
  }

  function getTitle(isFeatured, hasFileName) {
    if (isFeatured) {
      return hasFileName
        ? __(
            "Your featured image's description is a file name",
            "githugs-nudge",
          )
        : __("Your featured image needs a description", "githugs-nudge");
    }
    return hasFileName
      ? __("This photo's description is a file name", "githugs-nudge")
      : __("This photo needs a description", "githugs-nudge");
  }

  function getHelp(isFeatured) {
    return isFeatured
      ? __(
          "One sentence is enough. It saves right away, and it goes with the photo everywhere you use it.",
          "githugs-nudge",
        )
      : __(
          "One sentence is enough. You don't have to say it's a photo.",
          "githugs-nudge",
        );
  }

  function checkPhoto(photo) {
    const alt = photo.alt.trim();
    const url = photo.getAttribute("src");
    const hasFileName = alt !== "" && isFileName(alt, url);
    const isLink = photo.closest("a[href]") !== null;

    // js/featured-image.js makes this one
    const isFeatured = photo.dataset.nudgePreview !== undefined;

    if ((alt !== "" && !hasFileName) || (isDecoration(photo) && !isLink)) {
      return [];
    }

    return {
      element: photo,
      photo: photo.dataset.nudgePreview ?? url,
      title: getTitle(isFeatured, hasFileName),
      why: isLink
        ? __(
            "This photo is a link. Someone who can't see it won't know where it goes.",
            "githugs-nudge",
          )
        : __(
            "Someone who can't see it hears your description instead.",
            "githugs-nudge",
          ),
      ask: {
        label: isLink
          ? __("Where does it go?", "githugs-nudge")
          : __("What's happening in it?", "githugs-nudge"),
        help: getHelp(isFeatured),
        change: (answer) => describe(photo, answer),
      },

      // A photo that's a link always needs a description, and so does the main one
      choice:
        isLink || isFeatured
          ? undefined
          : {
              label: __("It's only decoration", "githugs-nudge"),
              change: () => markAsDecoration(photo),
            },
    };
  }

  addCheck({
    id: "alt-text",
    find: (post) =>
      findAll(post, "img[src]:not([data-mce-object])").flatMap(checkPhoto),
  });
})();
