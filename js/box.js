// BOX
// Made by githugs
//
// What you see next to your post. It shows one problem with the fix right there
//
// DECLARATIONS
// MAKING THINGS
// FIXING
// ONE PROBLEM
// ALL OF THEM
// FOLLOWING YOU
// START

(() => {
  const { speak } = wp.a11y;
  const { __, _n, sprintf } = wp.i18n;
  const { editor, featuredImage, findProblems } = window.githugsNudge;

  // ==================== DECLARATIONS ====================

  const ANSWER_ID = "githugs-nudge-answer";
  const HELP_ID = "githugs-nudge-help";

  const box = document.getElementById("githugs-nudge-box");
  const publishSpot = document.getElementById("githugs-nudge-publish");

  let problems = [];
  let position = 0;
  let shown; // What the box is showing right now
  let isFollowing = false;
  let isBoxShowing = true;

  // ==================== MAKING THINGS ====================

  function makeElement(name, properties, ...children) {
    const element = Object.assign(document.createElement(name), properties);
    element.append(...children);
    return element;
  }

  // The classes are from WordPress so they match your editor
  function makeButton(text, onclick, className = "button") {
    return makeElement("button", { type: "button", className, onclick }, text);
  }

  const count = makeElement("p", {
    className: "githugs-nudge-count",
    ariaLive: "polite",
  });
  const content = makeElement("div", { className: "githugs-nudge-content" });
  const arrows = makeElement(
    "div",
    { className: "githugs-nudge-arrows" },
    makeButton(__("Back", "githugs-nudge"), () => move(-1), "button-link"),
    makeButton(__("Next", "githugs-nudge"), () => move(1), "button-link"),
  );
  const closeButton = makeButton(
    __("Close", "githugs-nudge"),
    stopFollowing,
    "button-link githugs-nudge-close",
  );
  const nudge = makeElement(
    "div",
    { className: "githugs-nudge", role: "group", tabIndex: -1 },
    count,
    content,
    arrows,
    closeButton,
  );
  const publishCount = makeElement("p");

  // ==================== FIXING ====================

  // The button you pressed is gone now, so this keeps your place
  function finishFix() {
    update();
    nudge.focus({ preventScroll: true });
    speak(countLeft());
  }

  function fixInPost(edit) {
    editor.change(edit);
    finishFix();
  }

  async function saveAnswer({ ask, element }, input, message) {
    const answer = input.value.trim();

    if (answer === "") {
      input.ariaInvalid = "true";
      message.textContent = __("Write something first.", "githugs-nudge");
      input.focus();
    } else if (!featuredImage.isFeatured(element)) {
      fixInPost(() => ask.change(answer));
    } else if (await featuredImage.save(answer)) {
      finishFix();
    } else {
      message.textContent = __(
        "That didn't save. You might need someone who can edit this photo in the Media Library.",
        "githugs-nudge",
      );
    }
  }

  // ==================== ONE PROBLEM ====================

  function makeQuestion(problem) {
    const { help, label } = problem.ask;
    const message = makeElement("p", {
      className: "githugs-nudge-message",
      role: "alert",
    });
    const input = makeElement("input", {
      id: ANSWER_ID,
      type: "text",
      className: "widefat",
      autocomplete: "off",
    });
    const save = () => saveAnswer(problem, input, message);

    input.setAttribute("aria-describedby", HELP_ID);
    input.addEventListener("input", () => {
      input.ariaInvalid = null;
      message.textContent = "";
    });

    // Your post is one big form, so Enter would save all of it
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) {
        event.preventDefault();
        save();
      }
    });

    return makeElement(
      "div",
      { className: "githugs-nudge-question" },
      makeElement("label", { htmlFor: ANSWER_ID }, label),
      input,
      makeElement("p", { id: HELP_ID, className: "description" }, help),
      message,
      makeButton(__("Save", "githugs-nudge"), save, "button button-primary"),
    );
  }

  function makeActions(problem) {
    const { ask, choice, element, fix } = problem;
    const actions = [];

    if (ask) {
      actions.push(makeQuestion(problem));
    }
    if (fix) {
      actions.push(
        makeButton(
          fix.label,
          () => fixInPost(fix.change),
          "button button-primary",
        ),
      );
    }
    if (choice) {
      actions.push(makeButton(choice.label, () => fixInPost(choice.change)));
    }
    if (!featuredImage.isFeatured(element)) {
      actions.push(
        makeButton(
          __("Show me", "githugs-nudge"),
          () => showInPost(element),
          "button-link",
        ),
      );
    }
    return actions;
  }

  // The fixes need your post to be showing
  function makeWayToVisualTab() {
    return editor.hasVisualTab()
      ? makeButton(
          __("Go to the Visual tab to fix it", "githugs-nudge"),
          editor.goToVisualTab,
          "button button-primary",
        )
      : makeElement(
          "p",
          {},
          __(
            "Turn on the visual editor in your profile and I can help you fix it.",
            "githugs-nudge",
          ),
        );
  }

  function makeProblem(problem) {
    const { element, photo, quote, title, why } = problem;
    const canFix = editor.isVisual() || featuredImage.isFeatured(element);
    const parts = [makeElement("h3", {}, title)];

    if (photo) {
      parts.push(makeElement("img", { src: photo, alt: "" }));
    }
    if (quote) {
      parts.push(makeElement("p", { className: "githugs-nudge-quote" }, quote));
    }
    parts.push(makeElement("p", {}, why));

    return canFix
      ? [...parts, ...makeActions(problem)]
      : [...parts, makeWayToVisualTab()];
  }

  function makeAllGood() {
    return [
      makeElement("h3", {}, __("Looks good!!", "githugs-nudge")),
      makeElement(
        "p",
        {},
        __(
          "I didn't find anything to fix. I only check a few common things. Try your page with just a keyboard too.",
          "githugs-nudge",
        ),
      ),
    ];
  }

  // ==================== ALL OF THEM ====================

  function countLeft() {
    return problems.length === 0
      ? __("Nothing left to fix.", "githugs-nudge")
      : sprintf(
          /* translators: %d: how many problems are left. */
          _n(
            "%d thing to fix",
            "%d things to fix",
            problems.length,
            "githugs-nudge",
          ),
          problems.length,
        );
  }

  // If nothing changed I leave it alone, so you don't lose what you're typing
  function isAlreadyShowing(next) {
    return (
      shown !== undefined &&
      Object.keys(next).every((name) => next[name] === shown[name])
    );
  }

  function showContent() {
    const problem = problems[position];
    const next = {
      element: problem?.element,
      title: problem?.title,
      quote: problem?.quote,
      fix: problem?.fix?.label,
      isVisual: editor.isVisual(),
    };

    if (!isAlreadyShowing(next)) {
      shown = next;
      content.replaceChildren(
        ...(problem ? makeProblem(problem) : makeAllGood()),
      );
    }
  }

  function show() {
    const { length } = problems;

    count.hidden = length === 0;
    count.textContent = sprintf(
      /* translators: 1: which problem this is. 2: how many there are. */
      __("%1$d of %2$d", "githugs-nudge"),
      position + 1,
      length,
    );
    arrows.hidden = length < 2;
    nudge.ariaLabel = countLeft();
    showContent();

    // It only tells you. You can always publish
    if (publishSpot) {
      publishSpot.hidden = length === 0;
      publishCount.textContent = countLeft();
    }
  }

  function update() {
    problems = [featuredImage.getPost(), editor.getPost()]
      .filter(Boolean)
      .flatMap((post) => findProblems(post));

    // Fixing the last one in the list would leave you past the end
    position = Math.min(position, Math.max(problems.length - 1, 0));
    show();
  }

  function move(step) {
    position = (position + step + problems.length) % problems.length;
    show();
  }

  // ==================== FOLLOWING YOU ====================

  // Your post can be long, so the box comes with you after you press Show me
  function follow() {
    const isAway = isFollowing && !isBoxShowing;

    nudge.classList.toggle("githugs-nudge-away", isAway);
    closeButton.hidden = !isAway;
  }

  function startFollowing() {
    isFollowing = true;
    follow();
  }

  function stopFollowing() {
    isFollowing = false;
    follow();
    nudge.focus({ preventScroll: true });
  }

  function showInPost(element) {
    startFollowing();
    editor.showInPost(element);
  }

  // Closed boxes hide everything inside of them
  function openBox() {
    const postbox = box.closest(".postbox");

    if (postbox.classList.contains("closed")) {
      postbox.querySelector(".handlediv").click();
    }
    startFollowing();
    nudge.focus({ preventScroll: true });
  }

  // Knows when you scroll away from the box
  function watchScrolling() {
    const watcher = new IntersectionObserver(([{ isIntersecting }]) => {
      isBoxShowing = isIntersecting;
      follow();
    });

    watcher.observe(box.closest(".postbox"));
  }

  // ==================== START ====================

  function start() {
    box.append(nudge);
    publishSpot?.append(
      publishCount,
      makeButton(
        __("Show me how to fix it", "githugs-nudge"),
        openBox,
        "button-link",
      ),
    );

    follow();
    update();
    editor.watch(update);
    featuredImage.watch(update);
    watchScrolling();
  }

  if (box) {
    start();
  }
})();
