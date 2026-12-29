// PHOTOS WITH NO DESCRIPTION
// WCAG 1.1.1

(() => {
  const { __ } = wp.i18n;
  const { addCheck, skip } = window.githugsNudge;

  // Where each block keeps its photo and the description
  const PHOTO_BLOCKS = {
    "core/image": { url: "url", alt: "alt" },
    "core/media-text": { url: "mediaUrl", alt: "mediaAlt" },
    "nudge/featured-image": { url: "url", alt: "alt" },
  };

  const FILE_ENDING = /\.(avif|gif|heic|jpe?g|png|svg|webp)$/i;
  const CAMERA_NAME = /^(dsc|dscn|img|image|photo|pxl|screenshot|untitled)[\s_-]*\d*$/i;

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

  function getTitle(hasFileName, isFeatured) {
    if (isFeatured) {
      return hasFileName
        ? __("Your featured image's description is a file name", "githugs-nudge")
        : __("Your featured image needs a description", "githugs-nudge");
    }
    return hasFileName
      ? __("This photo's description is a file name", "githugs-nudge")
      : __("This photo needs a description", "githugs-nudge");
  }

  addCheck({
    id: "alt-text",

    find(blocks) {
      return blocks.flatMap((block) => {
        const names = PHOTO_BLOCKS[block.name];
        const { attributes } = block;

        if (!names || !attributes[names.url] || attributes.isDecorative) {
          return [];
        }
        if (attributes.mediaType === "video") {
          return [];
        }

        const url = attributes[names.url];
        const alt = (attributes[names.alt] ?? "").trim();
        const hasFileName = alt !== "" && isFileName(alt, url);
        const isFeatured = block.name === "nudge/featured-image";

        if (alt !== "" && !hasFileName) {
          return [];
        }

        return {
          block,
          photo: attributes.preview ?? url,
          title: getTitle(hasFileName, isFeatured),
          why: attributes.href
            ? __("This photo is a link. Someone who can't see it won't know where it goes.", "githugs-nudge")
            : __("Someone who can't see it hears your description instead.", "githugs-nudge"),
          ask: {
            label: attributes.href
              ? __("Where does it go?", "githugs-nudge")
              : __("What's happening in it?", "githugs-nudge"),
            help: isFeatured
              ? __("One sentence is enough. It saves right away, and it goes with the photo everywhere you use it.", "githugs-nudge")
              : __("One sentence is enough. You don't have to say it's a photo.", "githugs-nudge"),
            change: (answer) => ({ attributes: { [names.alt]: answer } }),
          },

          // A photo that's a link always needs a description, and so does the main one
          choice: attributes.href || isFeatured
            ? undefined
            : {
                label: __("It's only decoration", "githugs-nudge"),
                change: () => markAsDecoration(block, names),
              },
        };
      });
    },
  });

  // WordPress 7.1 has its own box for this. Older ones need mine
  function markAsDecoration(block, names) {
    const type = wp.blocks?.getBlockType(block.name);
    const change = type?.attributes.isDecorative
      ? { attributes: { isDecorative: true } }
      : skip(block, "alt-text");

    change.attributes[names.alt] = "";
    return change;
  }
})();
