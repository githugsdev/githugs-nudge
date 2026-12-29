// EDITOR
// Made by githugs
//
// Everything that touches the classic editor. The Visual tab is TinyMCE and the
// Text tab is a big text field, so your post can be in either one
//
// DECLARATIONS
// READING
// CHANGING
// WATCHING

(() => {
  const { parse } = window.githugsNudge;

  // ==================== DECLARATIONS ====================

  // WordPress calls the main editor this
  const EDITOR_ID = "content";
  const PAUSE = 400; // How long you stop typing before I check, in milliseconds
  const FLASH_TIME = 2000;
  const FLASH_COLOR = "#7f54b3";

  const textTab = document.getElementById(EDITOR_ID);

  // ==================== READING ====================

  // Nothing when you're in the Text tab
  function getVisualTab() {
    const editor = window.tinymce?.get(EDITOR_ID);
    return editor?.initialized && !editor.isHidden() ? editor : undefined;
  }

  // The Text tab doesn't have paragraphs until WordPress adds them
  function readTextTab() {
    const { value } = textTab;
    return parse(window.switchEditors?.wpautop(value) ?? value);
  }

  function getPost() {
    return getVisualTab()?.getBody() ?? readTextTab();
  }

  function isVisual() {
    return getVisualTab() !== undefined;
  }

  // ==================== CHANGING ====================

  // These are normal edits, so undo works on all of them
  function change(edit) {
    const editor = getVisualTab();

    editor.undoManager.transact(edit);
    editor.setDirty(true);
    editor.nodeChanged();
  }

  function flash(element) {
    element.animate(
      [
        { outline: `4px solid ${FLASH_COLOR}`, outlineOffset: "4px" },
        { outline: "4px solid transparent", outlineOffset: "4px" },
      ],
      { duration: FLASH_TIME, easing: "ease-in" },
    );
  }

  function showInPost(element) {
    getVisualTab().selection.select(element);
    element.scrollIntoView({ block: "center" });
    flash(element);
  }

  // Some people turn the Visual tab off in their profile
  function hasVisualTab() {
    return document.getElementById(`${EDITOR_ID}-tmce`) !== null;
  }

  function goToVisualTab() {
    window.switchEditors.go(EDITOR_ID, "tmce");
  }

  // ==================== WATCHING ====================

  function watch(onChange) {
    let timer;

    function wait() {
      clearTimeout(timer);
      timer = setTimeout(onChange, PAUSE);
    }

    function watchVisualTab(editor) {
      if (editor?.id === EDITOR_ID) {
        editor.on(
          "init input change keyup undo redo SetContent show hide",
          wait,
        );
      }
    }

    // The Visual tab can load before this file or after it
    watchVisualTab(window.tinymce?.get(EDITOR_ID));
    jQuery(document).on("tinymce-editor-setup", (event, editor) =>
      watchVisualTab(editor),
    );
    textTab.addEventListener("input", wait);
  }

  window.githugsNudge.editor = {
    change,
    getPost,
    goToVisualTab,
    hasVisualTab,
    isVisual,
    showInPost,
    watch,
  };
})();
