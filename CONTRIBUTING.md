# Contributing

## Add a check

Every file in `js/checks` is a check and WordPress loads all of them, so you only have to add a file.

```js
// HEADINGS WITH NOTHING IN THEM
// WCAG 1.3.1

(() => {
  const { __ } = wp.i18n;
  const { addCheck, findAll, getText } = window.githugsNudge;

  function describe(heading) {
    return {
      element: heading,
      title: __("This heading is empty", "githugs-nudge"),
      why: __("A screen reader still says it's there.", "githugs-nudge"),
      ask: {
        label: __("What should it say?", "githugs-nudge"),
        help: __("A few words are enough.", "githugs-nudge"),
        change(answer) {
          heading.textContent = answer;
        },
      },
    };
  }

  addCheck({
    id: "empty-headings",
    find: (post) =>
      findAll(post, "h1, h2, h3, h4, h5, h6")
        .filter((heading) => getText(heading) === "")
        .map(describe),
  });
})();
```

`post` is the element with your post in it. Use `findAll` instead of `querySelectorAll` because it skips what the editor adds for itself. Give back one thing for each problem:

| Name | What it's for |
| --- | --- |
| `element` | The element with the problem |
| `title` | What's wrong |
| `why` | Who it's hard for |
| `quote` | The words from the post, if there are any |
| `photo` | The address of the photo, if there is one |
| `ask` | A question. `change` gets the answer |
| `fix` | A button that fixes it |
| `choice` | A second button, like "Leave it bold" |

`change` only runs when someone presses the button. Change the element right there and undo works by itself. If the button means "this one is fine", use `skip(element, "your-check-id")` and it stays skipped.

## How to write the words

- Say it like you'd say it to a friend who has never heard of WCAG.
- Say who it's hard for and skip the rule number. Put that at the top of the file.
- Only add checks that are almost always right. If it's wrong a lot, people stop looking.

## Test it

```
npm install
npm test
```

Add a test for something it should find and one for something it should leave alone. Then try it in a real post with only your keyboard.

## Translate it

Spanish is in `languages/es.json`. Fix anything that sounds off. For a new language open an issue and I'll help you set it up.

## Make the zip

Commit first because it only packs what's committed.

```
npm run zip
```
