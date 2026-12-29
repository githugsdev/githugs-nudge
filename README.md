# Nudge

Spellcheck for accessibility in WordPress. It finds the small things that make a post hard to use and helps you fix them right in the editor.

Try it at [githugs.dev/a11y](https://githugs.dev/a11y/).

## What it finds

| Check | WCAG |
| --- | --- |
| Photos and featured images with no description, or a file name as the description | 1.1.1 |
| Links and buttons that say things like "click here" | 2.4.4 |
| Bold text pretending to be a heading | 1.3.1 |
| Headings that skip a level | 1.3.1 |
| Pasted embeds with no name | 4.1.2 |

It shows you one problem at a time with the fix right there. Before you publish it tells you what's left, but it never stops you.

Nudge can't tell you that your site meets WCAG. No plugin can. A person still has to try the page.

## Get it

You need WordPress 6.6 or newer. It works in the classic editor and the block editor.

1. Download `githugs-nudge.zip` from the [latest release](https://github.com/githugsdev/githugs-nudge/releases/latest).
2. In WordPress go to Plugins, Add Plugin, and then Upload Plugin.
3. Pick the zip, install it, and turn it on.
4. Open a post. In the classic editor look for the Nudge box next to your post. In the block editor press the speech bubble with a check at the top.

It works in English and Spanish.

## What it doesn't look at yet

- Cover photos, and tables in the block editor
- A Classic block inside of the block editor
- Synced patterns and anything that's part of your theme
- Color contrast

## Where everything is

| File | What's in it |
| --- | --- |
| `githugs-nudge.php` | Loads everything in the editor |
| `js/nudge.js` | The parts every check uses |
| `js/checks` | One file for each check |
| `js/problems.js` | What you see when it finds something |
| `js/featured-image.js` | Reads and saves the featured image's description |
| `js/panel.js` | Nudge in the block editor |
| `js/classic.js` | Nudge in the classic editor |
| `languages/es.json` | Spanish |
| `tests` | Tests for the checks |

There's nothing to build. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add a check or a language.

## Privacy

It only runs in the editor. Your visitors never download any of it and nothing you write gets sent anywhere.

## Support my projects

If it helps you, you can [support me on Ko-fi](https://ko-fi.com/githugs).

## License

[GPL 2.0 or later](LICENSE), same as WordPress.
