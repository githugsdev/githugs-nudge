// FEATURED IMAGE
// Made by githugs
//
// The featured image isn't in your post. Its description is saved with the photo in
// the Media Library, so this gets it and saves it there
//
// READING
// SAVING
// WATCHING

(() => {
  const { apiFetch } = wp;
  const { parse } = window.githugsNudge;

  // A tiny post with only your featured image in it, so the checks can read it
  let post;

  // ==================== READING ====================

  // WordPress uses -1 when there isn't one
  function getId() {
    return Number(document.getElementById("_thumbnail_id")?.value ?? -1);
  }

  function getPath(id) {
    return `/wp/v2/media/${id}`;
  }

  function makePost({
    alt_text: alt,
    media_details: details,
    source_url: url,
  }) {
    const body = parse("<img>");
    const preview = details?.sizes?.medium?.source_url ?? url;

    body.firstChild.alt = alt;
    body.firstChild.setAttribute("src", url);
    body.firstChild.dataset.nudgePreview = preview;
    return body;
  }

  async function load(id) {
    if (id <= 0) {
      return undefined;
    }

    try {
      return makePost(
        await apiFetch({
          path: `${getPath(id)}?_fields=alt_text,media_details,source_url`,
        }),
      );
    } catch {
      // If I can't read it then I don't know if it's wrong
      return undefined;
    }
  }

  function isFeatured(element) {
    return post?.contains(element) ?? false;
  }

  // ==================== SAVING ====================

  // Says if it worked
  async function save(alt) {
    try {
      const saved = await apiFetch({
        path: getPath(getId()),
        method: "POST",
        data: { alt_text: alt },
      });
      post = makePost(saved);
      return true;
    } catch {
      return false;
    }
  }

  // ==================== WATCHING ====================

  function watch(onChange) {
    let lastId;
    let wasOpen = false;

    async function update() {
      const id = getId();
      const found = await load(id);

      // You could've picked another one while this was loading
      if (id === getId()) {
        lastId = id;
        post = found;
        onChange();
      }
    }

    // WordPress swaps out everything in the Featured image box when you pick a new one
    function handleBoxChange() {
      if (getId() !== lastId) {
        update();
      }
    }

    // You can change the description in the Media Library too, so I look again when it closes
    function handleBodyChange() {
      const isOpen = document.body.classList.contains("modal-open");

      if (wasOpen && !isOpen) {
        update();
      }
      wasOpen = isOpen;
    }

    const featuredBox = document.getElementById("postimagediv");
    if (!featuredBox) {
      return;
    }

    new MutationObserver(handleBoxChange).observe(featuredBox, {
      childList: true,
      subtree: true,
    });
    new MutationObserver(handleBodyChange).observe(document.body, {
      attributeFilter: ["class"],
    });
    update();
  }

  window.githugsNudge.featuredImage = {
    getPost: () => post,
    isFeatured,
    save,
    watch,
  };
})();
