# קבוצת חשיבה במדעי המחשב

Academic project website — Technion Faculty of Education in Science and Technology,
supported by the Trump Foundation for Education.

---

## Folder structure

```
index.html          Entry point — do not edit for content or style changes
css/
  style.css         All styling (colors, fonts, layout, responsive)
js/
  content.js        All text content, section structure, links, logos
  engine.js         Page rendering engine — rarely needs editing
assets/
  fonts/
    NotoSansHebrew.woff2   Self-hosted Hebrew font (subset)
  images/
    header-bg.svg          Decorative SVG illustration in the page header
  logos/
    technion.png           Technion logo
    trump-foundation.svg   Trump Foundation logo
```

---

## How to edit text

Open `js/content.js`. Every piece of text, link, and section is defined there as a plain JavaScript object.

- **Page title** — `"title"` field at the top
- **Intro paragraph** — `"intro"` field
- **Tab sections** — the `"sections"` array; each object has an `"id"`, `"title"`, and `"blocks"`
- **Footer** — `"footer"` field

Inside blocks, use `\n\n` for a paragraph break and `**word**` for bold.

Links without a `"url"` are shown as "coming soon". Links to `#section-id` open that tab.

---

## How to replace logos

Drop a new file into `assets/logos/` and update the `"src"` path in `js/content.js`:

```js
{"src": "assets/logos/your-new-logo.png", "alt": "Institution name"}
```

---

## How to change colors or fonts

Open `css/style.css` and edit the CSS variables in the `#page` block near the top of the
Technion theme section:

```css
--navy: #02244A;
--blue: #346DB2;
--font-body: "Noto Sans Hebrew", Arial, sans-serif;
```

---

## How to add a section

In `js/content.js`, add a new object to the `"sections"` array:

```js
{
  "id": "new-section",
  "title": "כותרת",
  "blocks": [
    {"type": "text", "text": "..."}
  ]
}
```

The navigation tab appears automatically.

---

## Deployment (GitHub Pages)

Push the entire folder to a GitHub repository. Enable GitHub Pages from the repository
Settings → Pages → Branch: `main`, folder: `/ (root)`.

All paths are relative — no build step, no backend required.
