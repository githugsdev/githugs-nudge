// THE CLASSIC EDITOR
// Run it with: npm test

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const JS = new URL("../js/", import.meta.url);

// Puts a post in the Text tab and gives back what the box would show
function findInPost(html) {
  const { window } = new JSDOM(
    '<div class="postbox"><div id="githugs-nudge-box"></div></div><textarea id="content"></textarea>',
    { runScripts: "outside-only" },
  );
  let shown;

  window.wp = {
    i18n: {
      __: (text) => text,
      sprintf: (text) => text,
    },
    components: {},
    element: {
      createElement: (type, props) => ({ type, props }),
      createRoot: () => ({ render: ({ type }) => type() }),
      useEffect() {},
      useMemo: (make) => make(),
      useState: (start) => [typeof start === "function" ? start() : start, () => {}],
    },
  };
  window.document.getElementById("content").value = html;

  const checks = readdirSync(new URL("checks/", JS)).sort();
  for (const file of ["nudge.js", ...checks.map((name) => `checks/${name}`)]) {
    window.eval(readFileSync(new URL(file, JS), "utf8"));
  }

  // This one needs a real WordPress
  window.githugsNudge.useFeaturedImage = () => undefined;

  // Saves what it finds on the way to the box
  const { findProblems } = window.githugsNudge;
  window.githugsNudge.findProblems = (blocks) => {
    shown = findProblems(blocks);
    return shown;
  };
  window.eval(readFileSync(new URL("classic.js", JS), "utf8"));
  return [...shown].map(({ checkId }) => checkId);
}

test("finds the same problems it does in blocks", () => {
  assert.deepEqual(findInPost('<p><img src="/a.jpg"></p>'), ["alt-text"]);
  assert.deepEqual(findInPost('<p><a href="/a">Click here</a></p>'), ["vague-links"]);
  assert.deepEqual(findInPost("<p><b>What's next</b></p><p>A vote.</p>"), ["fake-headings"]);
  assert.deepEqual(findInPost("<h2>One</h2><h4>Two</h4>"), ["heading-order"]);
  assert.deepEqual(findInPost('<iframe src="https://example.com"></iframe>'), ["embed-titles"]);
});

test("finds links and photos inside of lists and tables once", () => {
  assert.deepEqual(
    findInPost('<ul><li>Parks<ul><li><a href="/a">here</a></li></ul></li></ul>'),
    ["vague-links"],
  );
  assert.deepEqual(
    findInPost('<table><tr><td><a href="/a"><img src="/a.jpg"></a></td></tr></table>'),
    ["alt-text"],
  );
});

test("leaves good posts alone", () => {
  assert.deepEqual(
    findInPost(`
      <h2>Budget</h2>
      <p><strong>Note:</strong> see <a href="/a">the budget</a>.</p>
      <p><img src="/a.jpg" alt="A green hill"></p>
      <blockquote><p>We did it</p><p><strong>Jane Doe</strong></p></blockquote>
      <iframe src="https://example.com" title="Council video"></iframe>
      <p>The end.</p>
    `),
    [],
  );
});

test("remembers what you skipped", () => {
  assert.deepEqual(findInPost('<p><img src="/a.jpg" alt="" role="presentation"></p>'), []);
  assert.deepEqual(
    findInPost('<p data-nudge-skip="fake-headings"><b>Big news</b></p><p>A vote.</p>'),
    [],
  );
});
