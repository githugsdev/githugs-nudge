// NUDGE CLASSIC
// Made by githugs
//
// Nudge in the classic editor. The checks look at blocks and a classic post doesn't
// have any, so this makes a list that looks like blocks and remembers where each one came from
//
// DECLARATIONS
// READING THE POST
// CHANGING THE POST
// WATCHING THE POST
// THE BOX
// START

(() => {
  const { Button } = wp.components;
  const {
    createElement: el,
    createPortal,
    createRoot,
    Fragment,
    useEffect,
    useMemo,
    useState,
  } = wp.element;
  const { __ } = wp.i18n;
  const { countLeft, findProblems, parse, Problems, toHtml, useFeaturedImage } =
    window.githugsNudge;

  // ==================== DECLARATIONS ====================

  // WordPress calls the main editor this
  const EDITOR_ID = "content";
  const PAUSE = 400; // how long you stop typing before I check, in milliseconds

  // Things the editor adds for itself. They never make it into your post
  const NOT_THE_POST =
    ".wpview, .mce-wp-more, .mce-wp-nextpage, [data-mce-object], [data-mce-bogus], [data-wp-preserve], script, style";

  // The editor puts pasted embeds inside of one of these
  const EMBED = 'iframe, [data-mce-object="iframe"]';

  const box = document.getElementById("githugs-nudge-box");
  const publishBox = document.getElementById("githugs-nudge-publish");
  const textTab = document.getElementById(EDITOR_ID);

  // ==================== READING THE POST ====================

  // Nothing when you're in the Text tab
  function getVisualEditor() {
    const editor = window.tinymce?.get(EDITOR_ID);
    return editor?.initialized && !editor.isHidden() ? editor : undefined;
  }

  const ids = new WeakMap();
  let lastId = 0;

  function getId(element) {
    if (!ids.has(element)) {
      lastId += 1;
      ids.set(element, `classic-${lastId}`);
    }
    return ids.get(element);
  }

  function makeBlock(element, name, attributes = {}, innerBlocks = []) {
    const nudgeSkip = element.dataset.nudgeSkip?.split(" ");

    return {
      clientId: getId(element),
      name,
      attributes: { ...attributes, metadata: { nudgeSkip } },
      innerBlocks,
      element,
    };
  }

  function readPhoto(element) {
    const href = element.closest("a[href]")?.getAttribute("href");

    return makeBlock(element, "core/image", {
      url: element.getAttribute("src"),
      alt: element.getAttribute("alt") ?? "",
      href,
      isDecorative:
        !href &&
        ["none", "presentation"].includes(element.getAttribute("role")),
    });
  }

  function readEmbed(element) {
    const getValue = (name) =>
      element.getAttribute(`data-mce-p-${name}`) ??
      element.getAttribute(name) ??
      "";
    const iframe = document.createElement("div");

    iframe.innerHTML = "<iframe></iframe>";
    iframe.firstChild.setAttribute("src", getValue("src"));
    iframe.firstChild.setAttribute("title", getValue("title"));
    return makeBlock(element, "core/html", { content: iframe.innerHTML });
  }

  function readWords(element) {
    const { localName } = element;

    if (element.textContent.trim() === "") {
      return [];
    }
    if (element.matches("a[href]")) {
      return makeBlock(element, "classic/link", { content: element.outerHTML });
    }
    if (/^h[1-6]$/.test(localName)) {
      return makeBlock(element, "core/heading", {
        level: Number(localName[1]),
        content: toHtml(element.textContent),
      });
    }

    // Links get checked by themselves, so this is only for the bold check
    if (localName === "p" && !element.querySelector("a[href]")) {
      return makeBlock(element, "core/paragraph", {
        content: element.innerHTML,
      });
    }
    return makeBlock(element, "classic/text");
  }

  function readElement(element) {
    if (element.matches(EMBED)) {
      return readEmbed(element);
    }
    if (element.matches(NOT_THE_POST)) {
      return [];
    }
    if (element.matches("img")) {
      return readPhoto(element);
    }

    const inside = readChildren(element);
    return element.matches("blockquote")
      ? makeBlock(element, "core/quote", {}, inside)
      : [...inside, readWords(element)].flat();
  }

  function readChildren(element) {
    return [...element.children].flatMap(readElement);
  }

  // The Text tab doesn't have paragraphs until WordPress adds them
  function getTextTabPost() {
    const { value } = textTab;
    return parse(window.switchEditors?.wpautop(value) ?? value);
  }

  function readPost() {
    return readChildren(getVisualEditor()?.getBody() ?? getTextTabPost());
  }

  // ==================== CHANGING THE POST ====================

  function swapTag(element, tag) {
    const swapped = element.ownerDocument.createElement(tag);

    for (const { name, value } of element.attributes) {
      swapped.setAttribute(name, value);
    }
    swapped.append(...element.childNodes);
    element.replaceWith(swapped);
    return swapped;
  }

  // Marks it so it stays skipped the next time you open the post
  function skip(element, { nudgeSkip }) {
    element.dataset.nudgeSkip = nudgeSkip.join(" ");
  }

  // How to change each kind of block
  const CHANGES = {
    "core/image"(element, { alt, metadata }) {
      element.setAttribute("alt", alt);
      if (metadata) {
        element.setAttribute("role", "presentation");
      } else {
        element.removeAttribute("role");
      }
    },

    "core/html"(element, { content }) {
      const title = parse(content).querySelector("iframe").title;
      const iframe = element.matches("iframe")
        ? element
        : element.querySelector("iframe");

      iframe?.setAttribute("title", title);
      if (iframe !== element) {
        element.setAttribute("data-mce-p-title", title);
      }
    },

    "core/heading"(element, { level }) {
      swapTag(element, `h${level}`);
    },

    "core/paragraph"(element, { metadata }) {
      skip(element, metadata);
    },

    "classic/link"(element, { content }) {
      element.textContent = parse(content).textContent;
      element.removeAttribute("aria-label");
    },
  };

  // These are normal edits, so undo works on all of them
  function makeChange({ element, name }, { attributes, replaceWith }) {
    const editor = getVisualEditor();

    editor.undoManager.transact(() => {
      if (replaceWith) {
        const { content, level } = replaceWith.attributes;
        swapTag(element, `h${level}`).innerHTML = content;
      } else {
        CHANGES[name](element, attributes);
      }
    });
    editor.setDirty(true);
    editor.nodeChanged();
  }

  function flash(element) {
    element.animate(
      [
        { outline: "4px solid #7f54b3", outlineOffset: "4px" },
        { outline: "4px solid transparent", outlineOffset: "4px" },
      ],
      { duration: 2000, easing: "ease-in" },
    );
  }

  function selectInPost({ element }) {
    getVisualEditor().selection.select(element);
    element.scrollIntoView({ block: "center" });
    flash(element);
  }

  // ==================== WATCHING THE POST ====================

  function watchPost(onChange) {
    let timer;

    function wait() {
      clearTimeout(timer);
      timer = setTimeout(onChange, PAUSE);
    }

    function watchEditor(editor) {
      if (editor.id === EDITOR_ID) {
        editor.on(
          "init input change keyup undo redo SetContent show hide",
          wait,
        );
      }
    }

    // The editor loads after this file, and only when you open the Visual tab
    const started = window.tinymce?.get(EDITOR_ID);
    if (started) {
      watchEditor(started);
    }
    jQuery(document).on("tinymce-editor-setup", (event, editor) =>
      watchEditor(editor),
    );
    textTab.addEventListener("input", wait);
  }

  function getPost() {
    return {
      blocks: readPost(),
      isVisual: Boolean(getVisualEditor()),
    };
  }

  function usePost() {
    const [post, setPost] = useState(getPost);
    const update = () => setPost(getPost());

    useEffect(() => watchPost(update), []);
    return { ...post, update };
  }

  function getFeaturedId() {
    return Number(document.getElementById("_thumbnail_id")?.value ?? 0);
  }

  // WordPress swaps out everything in the Featured image box when you pick a new one
  function useFeaturedId() {
    const [id, setId] = useState(getFeaturedId);

    useEffect(() => {
      const featuredBox = document.getElementById("postimagediv");
      if (!featuredBox) {
        return undefined;
      }

      const watcher = new MutationObserver(() => setId(getFeaturedId()));
      watcher.observe(featuredBox, { childList: true, subtree: true });
      return () => watcher.disconnect();
    }, []);
    return id;
  }

  // ==================== THE BOX ====================

  function SwitchToVisual() {
    // Some people turn the visual editor off in their profile
    if (!document.getElementById(`${EDITOR_ID}-tmce`)) {
      return el(
        "p",
        null,
        __(
          "Turn on the visual editor in your profile and I can help you fix it.",
          "githugs-nudge",
        ),
      );
    }

    return el(
      Button,
      {
        variant: "primary",
        onClick: () => window.switchEditors.go(EDITOR_ID, "tmce"),
        __next40pxDefaultSize: true,
      },
      __("Go to the Visual tab to fix it", "githugs-nudge"),
    );
  }

  // Knows when you scroll away from the box
  function useIsBoxShowing() {
    const [isShowing, setIsShowing] = useState(true);

    useEffect(() => {
      const watcher = new IntersectionObserver(([{ isIntersecting }]) =>
        setIsShowing(isIntersecting),
      );
      watcher.observe(box.closest(".postbox"));
      return () => watcher.disconnect();
    }, []);
    return isShowing;
  }

  // It only tells you. You can always publish
  function BeforePublish({ problems, onShow }) {
    return el(
      "div",
      { className: "githugs-nudge-publish" },
      el("p", null, countLeft(problems.length)),
      el(
        Button,
        { variant: "link", onClick: onShow },
        __("Show me how to fix it", "githugs-nudge"),
      ),
    );
  }

  // Closed boxes hide everything inside of them
  function openBox() {
    const postbox = box.closest(".postbox");

    if (postbox.classList.contains("closed")) {
      postbox.querySelector(".handlediv").click();
    }
    box.querySelector(".githugs-nudge").focus({ preventScroll: true });
  }

  function Nudge() {
    const { blocks, isVisual, update } = usePost();
    const featuredImage = useFeaturedImage(useFeaturedId());
    const problems = useMemo(
      () => findProblems([featuredImage, ...blocks].filter(Boolean)),
      [blocks, featuredImage?.clientId, featuredImage?.attributes.alt],
    );
    const [isFollowing, setIsFollowing] = useState(false);
    const isBoxShowing = useIsBoxShowing();
    const isAway = isFollowing && !isBoxShowing;

    function handleChange(block, change) {
      makeChange(block, change);
      update();
    }

    // Your post can be long, so the box comes with you
    function handleShow(block) {
      setIsFollowing(true);
      selectInPost(block);
    }

    function handleShowHow() {
      setIsFollowing(true);
      openBox();
    }

    return el(
      Fragment,
      null,
      el(
        "div",
        { className: isAway ? "githugs-nudge-away" : undefined },
        el(Problems, {
          problems,
          makeChange: handleChange,
          showInPost: handleShow,
          instead: isVisual ? undefined : el(SwitchToVisual),
        }),
        isAway &&
          el(
            Button,
            {
              className: "githugs-nudge-close",
              variant: "tertiary",
              onClick: () => setIsFollowing(false),
              __next40pxDefaultSize: true,
            },
            __("Close", "githugs-nudge"),
          ),
      ),
      publishBox &&
        problems.length > 0 &&
        createPortal(
          el(BeforePublish, { problems, onShow: handleShowHow }),
          publishBox,
        ),
    );
  }

  // ==================== START ====================

  if (box && textTab) {
    createRoot(box).render(el(Nudge));
  }
})();
