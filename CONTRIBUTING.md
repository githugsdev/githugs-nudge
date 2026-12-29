# Contributing

## Add a check

Every file in `js/checks` is a check and WordPress loads all of them, so you only have to add a file.

```js
(() => {
  const { __ } = wp.i18n;
  const { addCheck } = window.githugsNudge;

  addCheck({
    id: "empty-headings",

    find(blocks) {
      return blocks
        .filter(({ name, attributes }) => name === "core/heading" && !String(attributes.content ?? ""))
        .map((block) => ({
          block,
          title: __("This heading is empty", "githugs-nudge"),
          why: __("A screen reader still says it's there.", "githugs-nudge"),
          ask: {
            label: __("What should it say?", "githugs-nudge"),
            help: __("A few words are enough.", "githugs-nudge"),
            change: (answer) => ({ attributes: { content: answer } }),
          },
        }));
    },
  });
})();
```

`blocks` is every block in the post in the order you'd read it. Classic posts don't have blocks, so `js/classic.js` makes a list that looks the same. If your check changes a new kind of block, add how to change it to `CHANGES` in there. Give back one thing for each problem:

| Name | What it's for |
| --- | --- |
| `block` | The block with the problem |
| `title` | What's wrong |
| `why` | Who it's hard for |
| `quote` | The words from the post, if there are any |
| `part` | Tells two problems in the same block apart |
| `ask` | A question. `change` gets the answer |
| `fix` | A button that fixes it |
| `choice` | A second button, like "Leave it bold" |

`change` gives back what to change and the panel does it. It can be `{ attributes }` or `{ replaceWith: { name, attributes } }`. If the answer goes inside of HTML, use `toHtml(answer)` first.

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
