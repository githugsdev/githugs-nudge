// CHECKS
// Run it with: npm test
//
// DECLARATIONS
// PHOTOS
// LINKS
// HEADINGS
// EMBEDS
// EVERYTHING

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";

// ==================== DECLARATIONS ====================

const JS = new URL("../js/", import.meta.url);
const CHECKS = readdirSync(new URL("checks/", JS)).map(
  (name) => `checks/${name}`,
);
const FILES = [
  "nudge.js",
  ...CHECKS,
  "editor.js",
  "featured-image.js",
  "box.js",
];

const readCode = (file) => readFileSync(new URL(file, JS), "utf8");

let nudge;

// Loads the same checks WordPress does into an empty page
beforeEach(() => {
  const { window } = new JSDOM("", { runScripts: "outside-only" });
  window.wp = {
    i18n: {
      __: (text) => text,
      sprintf: (text, ...values) =>
        text.replace(/%(?:(\d)\$)?d/g, (_, place) => values[(place ?? 1) - 1]),
    },
  };

  for (const file of ["nudge.js", ...CHECKS]) {
    window.eval(readCode(file));
  }
  nudge = window.githugsNudge;
});

// Copied into a normal array because the page has its own kind
const findIn = (post) => [...nudge.findProblems(post)];
const find = (html) => findIn(nudge.parse(html));
const findIds = (html) => find(html).map(({ checkId }) => checkId);

// Makes a change and gives back the post
function changeIn(html, change) {
  const post = nudge.parse(html);
  change(findIn(post));
  return post;
}

// ==================== PHOTOS ====================

test("finds photos with no description", () => {
  assert.deepEqual(findIds('<p><img src="/cat.jpg"></p>'), ["alt-text"]);
  assert.deepEqual(findIds('<img src="/cat.jpg" alt=" ">'), ["alt-text"]);
});

test("finds file names used as a description", () => {
  for (const alt of [
    "IMG_4823",
    "photo.JPG",
    "DSC 0012",
    "city-council-2026",
  ]) {
    const html = `<img src="/city-council-2026.jpg?w=2" alt="${alt}">`;
    assert.deepEqual(findIds(html), ["alt-text"], alt);
  }
});

test("leaves good descriptions alone", () => {
  for (const alt of [
    "A cat asleep on a keyboard",
    "Cat",
    "Image of the week winners",
  ]) {
    assert.deepEqual(findIds(`<img src="/cat.jpg" alt="${alt}">`), [], alt);
  }
});

test("adds a description", () => {
  const post = changeIn('<img src="/a.jpg">', ([{ ask }]) =>
    ask.change('A "big" cat'),
  );
  assert.equal(post.firstChild.alt, 'A "big" cat');
  assert.deepEqual(findIn(post), []);
});

test("decoration stays skipped", () => {
  const post = changeIn('<img src="/a.jpg">', ([{ choice }]) =>
    choice.change(),
  );
  assert.equal(post.innerHTML, '<img src="/a.jpg" alt="" role="presentation">');
  assert.deepEqual(findIn(post), []);
});

test("a photo that's a link can't be decoration", () => {
  const [problem] = find(
    '<a href="/shop"><img src="/a.jpg" alt="" role="presentation"></a>',
  );
  assert.equal(problem.choice, undefined);
  assert.equal(problem.ask.label, "Where does it go?");
});

test("the featured image can't be decoration", () => {
  const [problem] = find(
    '<img src="/a.jpg" alt="" data-nudge-preview="/small.jpg">',
  );
  assert.equal(problem.title, "Your featured image needs a description");
  assert.equal(problem.photo, "/small.jpg");
  assert.equal(problem.choice, undefined);
});

// ==================== LINKS ====================

test("finds vague links in English and Spanish", () => {
  for (const text of [
    "Click here",
    "read more…",
    "<em>Here</em>",
    "Leer más",
    "¡Haz clic aquí!",
  ]) {
    assert.deepEqual(
      findIds(`<p>Hi <a href="/x">${text}</a></p>`),
      ["vague-links"],
      text,
    );
  }
});

test("leaves clear links alone", () => {
  assert.deepEqual(findIds('<p>Read <a href="/x">the budget here</a></p>'), []);
  assert.deepEqual(
    findIds('<p><a href="/x" aria-label="Read the budget">here</a></p>'),
    [],
  );
  assert.deepEqual(findIds('<p><a href="/x"></a></p>'), []);
});

test("only changes the link you're fixing", () => {
  const post = changeIn(
    '<a href="/a">here</a> and <a href="/b" aria-label="more"><em>here</em></a>',
    ([, { ask }]) => ask.change("the <map>"),
  );
  assert.equal(
    post.innerHTML,
    '<a href="/a">here</a> and <a href="/b">the &lt;map&gt;</a>',
  );
});

test("keeps the photo in a link", () => {
  const post = changeIn(
    '<a href="/a"><img src="/a.jpg" alt="A map">Click here</a>',
    ([{ ask }]) => ask.change("See the map"),
  );
  assert.equal(
    post.innerHTML,
    '<a href="/a"><img src="/a.jpg" alt="A map">See the map</a>',
  );
});

// ==================== HEADINGS ====================

test("finds headings that skip a level", () => {
  const post = changeIn(
    '<h2>One</h2><h4 class="big">Two <em>things</em></h4><h4>Three</h4>',
    (problems) => {
      assert.equal(problems.length, 1);
      problems[0].fix.change();
    },
  );
  assert.equal(
    post.innerHTML,
    '<h2>One</h2><h3 class="big">Two <em>things</em></h3><h4>Three</h4>',
  );
});

test("going back up isn't a skip", () => {
  assert.deepEqual(findIds("<h2>1</h2><h3>2</h3><h4>3</h4><h2>4</h2>"), []);
});

test("a post can start with a Heading 3", () => {
  assert.deepEqual(findIds("<h3>1</h3><h3>2</h3><h4>3</h4>"), []);
  assert.deepEqual(findIds("<h3>1</h3><h5>2</h5>"), ["heading-order"]);
  assert.deepEqual(findIds("<h4>1</h4>"), ["heading-order"]);
});

test("finds bold text pretending to be a heading", () => {
  const post = changeIn(
    '<h3>One</h3><p class="big"><strong>What <em>happens</em> <b>next</b></strong></p><p>Hi</p>',
    ([{ fix }]) => fix.change(),
  );
  assert.equal(
    post.innerHTML,
    '<h3>One</h3><h3 class="big">What <em>happens</em> next</h3><p>Hi</p>',
  );
});

test("bold text turns into the same heading as the others", () => {
  const [problem] = find("<p><b>Next</b></p><p>Hi</p><h3>One</h3>");
  assert.equal(problem.fix.label, "Make it a Heading 3");
});

test("finds bold text inside of a div", () => {
  assert.deepEqual(findIds("<div><p><b>Next</b></p><p>Hi</p></div>"), [
    "fake-headings",
  ]);
  assert.deepEqual(
    findIds('<p><b>Next</b></p><img src="/a.jpg" alt="A cat">'),
    ["fake-headings"],
  );
});

test("leaves normal bold text alone", () => {
  assert.deepEqual(
    findIds(`
      <p><strong>Note:</strong> bring a coat</p>
      <p><strong>Please bring a coat.</strong></p>
      <blockquote><p>Hi</p><p><strong>Jane</strong></p></blockquote>
      <p><strong>RELATED | <a href="/mayor">Mayor quits</a></strong></p>
      <p><strong> </strong></p>
      <p><strong>The end</strong></p>
      <p>&nbsp;</p>
    `),
    [],
  );
});

test("remembers when you leave it bold", () => {
  const post = changeIn(
    '<p data-nudge-skip="something-else"><b>Hello</b></p><p>Hi</p>',
    ([{ choice }]) => choice.change(),
  );
  assert.equal(
    post.firstChild.dataset.nudgeSkip,
    "something-else fake-headings",
  );
  assert.deepEqual(findIn(post), []);
});

// ==================== EMBEDS ====================

test("names embeds you pasted in", () => {
  const post = changeIn(
    '<iframe src="https://www.facebook.com/a" title=""></iframe><iframe title="Map" src="/b"></iframe>',
    (problems) => {
      assert.equal(problems.length, 1);
      assert.equal(problems[0].quote, "facebook.com");
      problems[0].ask.change("A video");
    },
  );
  assert.equal(post.firstChild.title, "A video");
});

test("names embeds in the Visual tab once", () => {
  const post = changeIn(
    '<span data-mce-object="iframe" data-mce-p-src="https://example.org/a"><iframe src="about:blank"></iframe></span>',
    (problems) => {
      assert.equal(problems.length, 1);
      assert.equal(problems[0].quote, "example.org");
      problems[0].ask.change("A map");
    },
  );
  assert.equal(post.firstChild.getAttribute("data-mce-p-title"), "A map");
  assert.equal(post.querySelector("iframe").title, "A map");
  assert.deepEqual(findIn(post), []);
});

// ==================== EVERYTHING ====================

test("goes in the order you read the post and looks inside of everything", () => {
  assert.deepEqual(
    findIds(`
      <ul><li>Parks<ul><li><a href="/x">here</a></li></ul></li></ul>
      <table><tr><td><a href="/a"><img src="/a.jpg"></a></td></tr></table>
      <h4>Budget</h4>
      <iframe src="/map"></iframe>
      <p><a href="/x">Read more</a></p>
    `),
    ["vague-links", "alt-text", "heading-order", "embed-titles", "vague-links"],
  );
});

test("skips what the editor adds for itself", () => {
  assert.deepEqual(
    findIds(`
      <div class="wpview"><iframe src="/a"></iframe><img src="/a.jpg"></div>
      <img class="mce-wp-more" src="/a.gif">
      <img data-mce-object="video" src="/a.gif">
      <p data-mce-bogus="all"><a href="/a">here</a></p>
    `),
    [],
  );
});

test("Spanish has every word and nothing extra", () => {
  const { "": info, ...spanish } = JSON.parse(readCode("../languages/es.json"));
  const code = FILES.map(readCode).join("\n");
  const words = [
    ...code.matchAll(/\b_[_n]\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g),
  ].map(([, text]) => new Function(`return ${text}`)());

  assert.equal(info.lang, "es");
  assert.deepEqual(new Set(Object.keys(spanish)), new Set(words));
});
