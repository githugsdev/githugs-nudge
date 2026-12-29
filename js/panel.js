// NUDGE PANEL
// Made by githugs
//
// Nudge in the block editor. js/checks finds the problems and js/problems.js shows them
//
// READING AND CHANGING THE POST
// BEFORE YOU PUBLISH
// START

(() => {
  const { Button } = wp.components;
  const { createBlock } = wp.blocks;
  const { dispatch, useSelect } = wp.data;
  const { PluginPrePublishPanel, PluginSidebar } = wp.editor;
  const { createElement: el, Fragment, useDeferredValue, useMemo } = wp.element;
  const { __ } = wp.i18n;
  const { countLeft, findProblems, Problems, useFeaturedImage } =
    window.githugsNudge;

  const PLUGIN = "githugs-nudge";
  const SIDEBAR = "nudge";

  // ==================== READING AND CHANGING THE POST ====================

  // When the template is showing, the post is inside of a block called post content
  function getPostBlocks(select) {
    const { getBlocks, getBlocksByName } = select("core/block-editor");
    const [postContent] = getBlocksByName("core/post-content");
    return getBlocks(postContent);
  }

  function getFeaturedId(select) {
    return select("core/editor").getEditedPostAttribute("featured_media");
  }

  // Waits for a pause so it never slows down your typing
  function useProblems() {
    const blocks = useDeferredValue(useSelect(getPostBlocks, []));
    const featuredImage = useFeaturedImage(useSelect(getFeaturedId, []));

    return useMemo(
      () => findProblems([featuredImage, ...blocks].filter(Boolean)),
      [blocks, featuredImage?.clientId, featuredImage?.attributes.alt],
    );
  }

  // These are normal edits, so undo works on all of them
  function makeChange({ clientId }, { attributes, innerContent, replaceWith }) {
    const { replaceBlock, updateBlock, updateBlockAttributes } =
      dispatch("core/block-editor");

    if (replaceWith) {
      replaceBlock(
        clientId,
        createBlock(replaceWith.name, replaceWith.attributes),
      );
    } else if (innerContent) {
      updateBlock(clientId, { innerContent });
    } else {
      updateBlockAttributes(clientId, attributes);
    }
  }

  function showInPost({ clientId }) {
    const { flashBlock, selectBlock } = dispatch("core/block-editor");
    selectBlock(clientId);
    flashBlock(clientId);
  }

  // ==================== BEFORE YOU PUBLISH ====================

  function openSidebar() {
    dispatch("core/editor").closePublishSidebar();
    dispatch("core/edit-post").openGeneralSidebar(`${PLUGIN}/${SIDEBAR}`);
  }

  // It only tells you. You can always publish
  function BeforePublish({ problems }) {
    const titles = [...new Set(problems.map(({ title }) => title))];

    return el(
      PluginPrePublishPanel,
      { title: countLeft(problems.length), initialOpen: true, icon: null },
      el(
        "ul",
        { className: "githugs-nudge-list" },
        titles.map((title) => el("li", { key: title }, title)),
      ),
      el(
        Button,
        {
          variant: "secondary",
          onClick: openSidebar,
          __next40pxDefaultSize: true,
        },
        __("Show me how to fix it", "githugs-nudge"),
      ),
    );
  }

  // ==================== START ====================

  const icon = el(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: 24,
      height: 24,
      "aria-hidden": true,
      style: {
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.5,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      },
    },
    el("path", {
      d: "M7 4.75h10a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-4l-3.5 3v-3H7a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 7 4.75Z",
    }),
    el("path", { d: "m9 10.9 2.1 2.1 4-4.3" }),
  );

  function Nudge() {
    const problems = useProblems();

    return el(
      Fragment,
      null,
      el(
        PluginSidebar,
        { name: SIDEBAR, title: __("Nudge", "githugs-nudge"), icon },
        el(Problems, { problems, makeChange, showInPost }),
      ),
      problems.length > 0 && el(BeforePublish, { problems }),
    );
  }

  wp.plugins.registerPlugin(PLUGIN, { render: Nudge, icon });
})();
