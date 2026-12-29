// NUDGE PANEL
// Made by githugs
//
// What you see in the editor. js/checks finds the problems and this shows them
//
// READING AND CHANGING THE POST
// ONE PROBLEM
// SIDEBAR
// BEFORE YOU PUBLISH
// START

(() => {
  const { speak } = wp.a11y;
  const { Button, TextControl } = wp.components;
  const { createBlock } = wp.blocks;
  const { dispatch, useSelect } = wp.data;
  const { PluginPrePublishPanel, PluginSidebar } = wp.editor;
  const {
    createElement: el,
    Fragment,
    useDeferredValue,
    useEffect,
    useMemo,
    useRef,
    useState,
  } = wp.element;
  const { __, _n, sprintf } = wp.i18n;
  const { findProblems } = window.githugsNudge;

  const PLUGIN = "githugs-nudge";
  const SIDEBAR = "nudge";

  // ==================== READING AND CHANGING THE POST ====================

  // When the template is showing, the post is inside of a block called post content
  function getPostBlocks(select) {
    const { getBlocks, getBlocksByName } = select("core/block-editor");
    const [postContent] = getBlocksByName("core/post-content");
    return getBlocks(postContent);
  }

  // Waits for a pause so it never slows down your typing
  function useProblems() {
    const blocks = useDeferredValue(useSelect(getPostBlocks, []));
    return useMemo(() => findProblems(blocks), [blocks]);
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

  function countLeft(count) {
    return count === 0
      ? __("Nothing left to fix.", "githugs-nudge")
      : sprintf(
          /* translators: %d: how many problems are left. */
          _n("%d thing to fix", "%d things to fix", count, "githugs-nudge"),
          count,
        );
  }

  // ==================== ONE PROBLEM ====================

  function AskForm({ ask, onAnswer }) {
    const [answer, setAnswer] = useState("");
    const [isMissing, setIsMissing] = useState(false);

    function handleSubmit(event) {
      event.preventDefault();

      if (answer.trim() === "") {
        setIsMissing(true);
        event.currentTarget.querySelector("input").focus();
      } else {
        onAnswer(ask.change(answer.trim()));
      }
    }

    return el(
      "form",
      { onSubmit: handleSubmit },
      el(TextControl, {
        label: ask.label,
        help: ask.help,
        value: answer,
        onChange(value) {
          setAnswer(value);
          setIsMissing(false);
        },
        "aria-invalid": isMissing,
        autoComplete: "off",
        __next40pxDefaultSize: true,
        __nextHasNoMarginBottom: true,
      }),
      isMissing &&
        el(
          "p",
          { className: "githugs-nudge-missing", role: "alert" },
          __("Write something first.", "githugs-nudge"),
        ),
      el(
        Button,
        {
          variant: "primary",
          type: "submit",
          __next40pxDefaultSize: true,
        },
        __("Save", "githugs-nudge"),
      ),
    );
  }

  function Problem({ problem, onFix }) {
    const { ask, block, choice, fix, photo, quote, title, why } = problem;

    return el(
      "div",
      { className: "githugs-nudge-problem" },
      el("h3", null, title),
      photo && el("img", { src: photo, alt: "" }),
      quote && el("p", { className: "githugs-nudge-quote" }, quote),
      el("p", null, why),
      ask && el(AskForm, { ask, onAnswer: (change) => onFix(block, change) }),
      fix &&
        el(
          Button,
          {
            variant: "primary",
            onClick: () => onFix(block, fix.change()),
            __next40pxDefaultSize: true,
          },
          fix.label,
        ),
      el(
        "div",
        { className: "githugs-nudge-more" },
        choice &&
          el(
            Button,
            {
              variant: "secondary",
              onClick: () => onFix(block, choice.change()),
              __next40pxDefaultSize: true,
            },
            choice.label,
          ),
        el(
          Button,
          {
            variant: "tertiary",
            onClick: () => showInPost(block),
            __next40pxDefaultSize: true,
          },
          __("Show me", "githugs-nudge"),
        ),
      ),
    );
  }

  // ==================== SIDEBAR ====================

  function AllGood() {
    return el(
      "div",
      { className: "githugs-nudge-good" },
      el("h3", null, __("Looks good!!", "githugs-nudge")),
      el(
        "p",
        null,
        __("I didn't find anything to fix. I only check a few common things. Try your page with just a keyboard too.", "githugs-nudge"),
      ),
    );
  }

  function Problems({ problems }) {
    const [position, setPosition] = useState(0);
    const area = useRef();
    const justFixed = useRef(false);
    const count = problems.length;

    // Fixing the last one in the list would leave you past the end
    const current = Math.min(position, Math.max(count - 1, 0));

    // The button you pressed is gone now, so this keeps your place
    useEffect(() => {
      if (justFixed.current) {
        justFixed.current = false;
        area.current.focus();
        speak(countLeft(count));
      }
    }, [problems]);

    function handleFix(block, change) {
      justFixed.current = true;
      makeChange(block, change);
    }

    function move(step) {
      setPosition((current + step + count) % count);
    }

    return el(
      "div",
      {
        className: "githugs-nudge",
        ref: area,
        role: "group",
        "aria-label": countLeft(count),
        tabIndex: -1,
      },
      count === 0
        ? el(AllGood)
        : el(
            Fragment,
            null,
            el(
              "p",
              { className: "githugs-nudge-count", "aria-live": "polite" },
              sprintf(
                /* translators: 1: which problem this is. 2: how many there are. */
                __("%1$d of %2$d", "githugs-nudge"),
                current + 1,
                count,
              ),
            ),
            el(Problem, {
              key: problems[current].id,
              problem: problems[current],
              onFix: handleFix,
            }),
            count > 1 &&
              el(
                "div",
                { className: "githugs-nudge-arrows" },
                el(
                  Button,
                  {
                    variant: "tertiary",
                    onClick: () => move(-1),
                    __next40pxDefaultSize: true,
                  },
                  __("Back", "githugs-nudge"),
                ),
                el(
                  Button,
                  {
                    variant: "tertiary",
                    onClick: () => move(1),
                    __next40pxDefaultSize: true,
                  },
                  __("Next", "githugs-nudge"),
                ),
              ),
          ),
    );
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
        el(Problems, { problems }),
      ),
      problems.length > 0 && el(BeforePublish, { problems }),
    );
  }

  wp.plugins.registerPlugin(PLUGIN, { render: Nudge, icon });
})();
