// CHECKS
// Run it with: npm test

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";

const JS = new URL("../js/", import.meta.url);
let nudge;
let nextId = 0;

function makeBlock(name, attributes = {}, innerBlocks = [], innerContent) {
  nextId += 1;
  return {
    clientId: String(nextId),
    name: `core/${name}`,
    attributes,
    innerBlocks,
    ...(innerContent && { innerContent }),
  };
}

const paragraph = (content) => makeBlock("paragraph", { content });
const heading = (level, content = "Title") =>
  makeBlock("heading", { level, content });

// Copied into a normal array because the page has its own kind
const find = (...blocks) => [...nudge.findProblems(blocks)];
const findIds = (...blocks) => find(...blocks).map(({ checkId }) => checkId);

// Loads the same files WordPress does into an empty page
beforeEach(() => {
  const { window } = new JSDOM("", { runScripts: "outside-only" });
  window.wp = {
    i18n: {
      __: (text) => text,
      sprintf: (text, ...values) =>
        text.replace(/%(?:(\d)\$)?d/g, (_, place) => values[(place ?? 1) - 1]),
    },
  };

  const checks = readdirSync(new URL("checks/", JS)).sort();
  for (const file of ["nudge.js", ...checks.map((name) => `checks/${name}`)]) {
    window.eval(readFileSync(new URL(file, JS), "utf8"));
  }
  nudge = window.githugsNudge;
});

// ==================== PHOTOS ====================

test("finds photos with no description", () => {
  assert.deepEqual(findIds(makeBlock("image", { url: "/cat.jpg", alt: "" })), ["alt-text"]);
  assert.deepEqual(findIds(makeBlock("media-text", { mediaUrl: "/cat.jpg", mediaType: "image" })), ["alt-text"]);
});

test("finds file names used as a description", () => {
  for (const alt of ["IMG_4823", "photo.JPG", "DSC 0012", "city-council-2026"]) {
    assert.equal(find(makeBlock("image", { url: "/city-council-2026.jpg", alt })).length, 1, alt);
  }
});

test("leaves good descriptions alone", () => {
  for (const alt of ["A cat asleep on a keyboard", "Cat", "Image of the week winners"]) {
    assert.equal(find(makeBlock("image", { url: "/cat.jpg", alt })).length, 0, alt);
  }
});

test("skips empty, decorative, and video blocks", () => {
  assert.deepEqual(
    find(
      makeBlock("image", {}),
      makeBlock("image", { url: "/a.jpg", isDecorative: true }),
      makeBlock("media-text", { mediaUrl: "/a.mp4", mediaType: "video" }),
    ),
    [],
  );
});

test("a linked photo can't be decoration", () => {
  const [problem] = find(makeBlock("image", { url: "/a.jpg", href: "/shop" }));
  assert.equal(problem.choice, undefined);
});

test("decoration stays skipped on older WordPress", () => {
  const block = makeBlock("image", { url: "/a.jpg", alt: "" });
  const [problem] = find(block);
  Object.assign(block.attributes, problem.choice.change().attributes);
  assert.equal(find(block).length, 0);
});

// ==================== LINKS ====================

test("finds vague links in English and Spanish", () => {
  for (const text of ["Click here", "read more…", "<em>Here</em>", "Leer más", "¡Haz clic aquí!"]) {
    assert.equal(find(paragraph(`Hi <a href="/x">${text}</a>`)).length, 1, text);
  }
});

test("leaves clear links alone", () => {
  assert.equal(find(paragraph('Read <a href="/x">the budget here</a>')).length, 0);
});

test("only changes the link you're fixing", () => {
  const block = paragraph('<a href="/a">here</a> and <a href="/b">here</a> &amp; <b>done</b>');
  const { attributes } = find(block)[1].ask.change("the <map>");
  assert.equal(
    attributes.content,
    '<a href="/a">here</a> and <a href="/b">the &lt;map&gt;</a> &amp; <b>done</b>',
  );
});

test("finds vague buttons", () => {
  const block = makeBlock("button", { url: "/x", text: "Learn more" });
  assert.equal(find(block)[0].ask.change("Q&A").attributes.text, "Q&amp;A");
});

// ==================== HEADINGS ====================

test("finds headings that skip a level", () => {
  const [problem, ...others] = find(heading(2), heading(4), heading(4));
  assert.equal(problem.fix.change().attributes.level, 3);
  assert.equal(others.length, 0);
});

test("going back up isn't a skip", () => {
  assert.equal(find(heading(2), heading(3), heading(4), heading(2)).length, 0);
});

test("finds bold text pretending to be a heading", () => {
  const block = paragraph("<strong>What <em>happens</em> next</strong>");
  const [problem] = find(heading(2), heading(3), block, paragraph("Hi"));
  const { replaceWith } = problem.fix.change();
  assert.equal(replaceWith.attributes.content, "What <em>happens</em> next");
  assert.equal(replaceWith.attributes.level, 3);
});

test("leaves normal bold text alone", () => {
  assert.deepEqual(
    find(
      paragraph("<strong>Note:</strong> bring a coat"),
      paragraph("<strong>Please bring a coat.</strong>"),
      makeBlock("quote", {}, [paragraph("Hi"), paragraph("<strong>Jane</strong>")]),
      paragraph("<strong>The end</strong>"),
    ),
    [],
  );
});

test("remembers when you leave it bold", () => {
  const block = paragraph("<strong>Hello</strong>");
  block.attributes.metadata = { name: "Mine" };
  const [problem] = find(block, paragraph("Hi"));
  Object.assign(block.attributes, problem.choice.change().attributes);
  assert.equal(block.attributes.metadata.name, "Mine");
  assert.equal(find(block, paragraph("Hi")).length, 0);
});

// ==================== EMBEDS ====================

const EMBED = '<div data-x="1 > 0"><iframe src="https://www.facebook.com/a?b=1&c=2"></iframe><script>"<b>"</script></div>';
const NAMED = EMBED.replace("<iframe", '<iframe title="The &quot;vote&quot;"');

test("names embeds without touching the rest of the code", () => {
  const [old] = find(makeBlock("html", { content: EMBED }));
  assert.equal(old.quote, "facebook.com");
  assert.equal(old.ask.change('The "vote"').attributes.content, NAMED);

  const [current] = find(makeBlock("html", {}, [], [EMBED, null]));
  assert.deepEqual([...current.ask.change('The "vote"').innerContent], [NAMED, null]);
});

test("replaces an empty name and leaves good ones alone", () => {
  const html = '<iframe title="" src="/a"></iframe><iframe title="Map" src="/b"></iframe>';
  const problems = find(makeBlock("html", { content: html }));
  assert.equal(problems.length, 1);
  assert.equal(
    problems[0].ask.change("$& video").attributes.content,
    '<iframe title="$&amp; video" src="/a"></iframe><iframe title="Map" src="/b"></iframe>',
  );
});

// ==================== EVERYTHING ====================

test("goes in the order you read the post and looks inside groups", () => {
  assert.deepEqual(
    findIds(
      makeBlock("group", {}, [paragraph('<a href="/x">here</a>')]),
      makeBlock("image", { url: "/a.jpg" }),
      heading(4),
    ),
    ["vague-links", "alt-text", "heading-order"],
  );
});

test("Spanish has every word", () => {
  const spanish = JSON.parse(readFileSync(new URL("../languages/es.json", import.meta.url)));
  const files = ["panel.js", ...readdirSync(new URL("checks/", JS)).map((name) => `checks/${name}`)];
  const code = files.map((file) => readFileSync(new URL(file, JS), "utf8")).join("\n");

  for (const [, text] of code.matchAll(/__?n?\(\s*("(?:[^"\\]|\\.)*"),/g)) {
    assert.ok(spanish[JSON.parse(text)], text);
  }
});

// ==================== RELATED STORIES ====================

test("leaves a bold line with a link in it alone", () => {
  assert.deepEqual(
    findIds(
      paragraph('<strong>RELATED | <a href="/mayor">Mayor quits</a></strong>'),
      paragraph("The vote is in January."),
    ),
    [],
  );
});

// ==================== FEATURED IMAGE ====================

test("checks the featured image and always asks for a description", () => {
  const [problem] = find(
    makeBlock("paragraph", { content: "Hi" }),
    { ...makeBlock("image", { url: "/a.jpg", alt: "" }), name: "nudge/featured-image" },
  );
  assert.equal(problem.title, "Your featured image needs a description");
  assert.equal(problem.choice, undefined);
});

// ==================== WHERE A POST STARTS ====================

test("a post can start with a Heading 3", () => {
  assert.equal(find(heading(3), heading(3), heading(4)).length, 0);
  assert.deepEqual(findIds(heading(3), heading(5)), ["heading-order"]);
  assert.deepEqual(findIds(heading(4)), ["heading-order"]);
});

test("bold text turns into the same heading as the others", () => {
  const [problem] = find(paragraph("<b>Next</b>"), paragraph("Hi"), heading(3));
  assert.equal(problem.fix.change().replaceWith.attributes.level, 3);
});
