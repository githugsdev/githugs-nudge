// FEATURED IMAGE
// Made by githugs
//
// The featured image isn't in your post. Its description is saved with the photo in
// the Media Library, so this gets it and saves it there. Both editors use it

(() => {
  const { apiFetch } = wp;
  const { useEffect, useState } = wp.element;

  const getPath = (id) => `/wp/v2/media/${id}`;

  async function loadPhoto(id) {
    try {
      const photo = await apiFetch({
        path: `${getPath(id)}?_fields=id,alt_text,source_url,media_details`,
      });
      const { medium } = photo.media_details?.sizes ?? {};

      return {
        id,
        alt: photo.alt_text,
        url: photo.source_url,
        preview: medium?.source_url ?? photo.source_url,
      };
    } catch {
      // If I can't read it then I don't know if it's wrong
      return undefined;
    }
  }

  // You can change the description in the Media Library too, so I look again when it closes
  function watchMediaLibrary(onClose) {
    let wasOpen = false;

    const watcher = new MutationObserver(() => {
      const isOpen = document.body.classList.contains("modal-open");
      if (wasOpen && !isOpen) {
        onClose();
      }
      wasOpen = isOpen;
    });

    watcher.observe(document.body, { attributeFilter: ["class"] });
    return () => watcher.disconnect();
  }

  // Gives back something that looks like a block so the checks can read it
  function useFeaturedImage(id) {
    const [photo, setPhoto] = useState();

    useEffect(() => {
      let isCurrent = true;

      async function load() {
        const found = id > 0 ? await loadPhoto(id) : undefined;
        if (isCurrent) {
          setPhoto(found);
        }
      }

      load();
      const stopWatching = watchMediaLibrary(load);
      return () => {
        isCurrent = false;
        stopWatching();
      };
    }, [id]);

    // Says if it worked
    async function save({ alt }) {
      try {
        await apiFetch({
          path: getPath(id),
          method: "POST",
          data: { alt_text: alt },
        });
        setPhoto({ ...photo, alt });
        return true;
      } catch {
        return false;
      }
    }

    // It takes a moment to load a new one
    if (photo?.id !== id) {
      return undefined;
    }

    const { alt, preview, url } = photo;
    return {
      clientId: `featured-image-${id}`,
      name: "nudge/featured-image",
      attributes: { alt, preview, url },
      innerBlocks: [],
      save,
    };
  }

  window.githugsNudge.useFeaturedImage = useFeaturedImage;
})();
