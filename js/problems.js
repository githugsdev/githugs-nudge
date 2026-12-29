// PROBLEMS
// Made by githugs
//
// What you see when Nudge finds something. The block editor and the classic one both use it
//
// ONE PROBLEM
// ALL OF THEM

(() => {
  const { speak } = wp.a11y;
  const { Button, TextControl } = wp.components;
  const {
    createElement: el,
    Fragment,
    useEffect,
    useRef,
    useState,
  } = wp.element;
  const { __, _n, sprintf } = wp.i18n;

  // ==================== ONE PROBLEM ====================

  function AskForm({ ask, onAnswer }) {
    const [answer, setAnswer] = useState("");
    const [isMissing, setIsMissing] = useState(false);

    function handleSubmit(event) {
      event.preventDefault();

      // The classic editor is one big form and this one is inside of it
      event.stopPropagation();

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

  // The fixes need the post to be showing. In the Text tab you get a button to go there
  function Actions({ problem, didFail, onFix, showInPost }) {
    const { ask, block, choice, fix } = problem;

    return el(
      Fragment,
      null,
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
        // The featured image saves itself because it isn't in the post
        !block.save &&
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
      didFail &&
        el(
          "p",
          { className: "githugs-nudge-missing", role: "alert" },
          __(
            "That didn't save. You might need someone who can edit this photo in the Media Library.",
            "githugs-nudge",
          ),
        ),
    );
  }

  function Problem({ problem, instead, ...rest }) {
    const { block, photo, quote, title, why } = problem;
    const actions = el(Actions, { problem, ...rest });

    return el(
      "div",
      { className: "githugs-nudge-problem" },
      el("h3", null, title),
      photo && el("img", { src: photo, alt: "" }),
      quote && el("p", { className: "githugs-nudge-quote" }, quote),
      el("p", null, why),
      block.save ? actions : (instead ?? actions),
    );
  }

  // ==================== ALL OF THEM ====================

  function countLeft(count) {
    return count === 0
      ? __("Nothing left to fix.", "githugs-nudge")
      : sprintf(
          /* translators: %d: how many problems are left. */
          _n("%d thing to fix", "%d things to fix", count, "githugs-nudge"),
          count,
        );
  }

  function AllGood() {
    return el(
      "div",
      { className: "githugs-nudge-good" },
      el("h3", null, __("Looks good!!", "githugs-nudge")),
      el(
        "p",
        null,
        __(
          "I didn't find anything to fix. I only check a few common things. Try your page with just a keyboard too.",
          "githugs-nudge",
        ),
      ),
    );
  }

  // Each editor changes the post its own way, so it gives me makeChange and showInPost
  function Problems({ problems, makeChange, showInPost, instead }) {
    const [position, setPosition] = useState(0);
    const [didFail, setDidFail] = useState(false);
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

    async function handleFix(block, change) {
      justFixed.current = true;

      if (block.save) {
        const didSave = await block.save(change.attributes);
        justFixed.current &&= didSave;
        setDidFail(!didSave);
      } else {
        makeChange(block, change);
      }
    }

    function move(step) {
      setDidFail(false);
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
              didFail,
              onFix: handleFix,
              showInPost,
              instead,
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

  Object.assign(window.githugsNudge, { Problems, countLeft });
})();
