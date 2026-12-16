# Zen Paws Pet Spa website

Static website for Zen Paws Pet Spa, Burlington, Vermont. Hosted on Cloudflare Pages.
Booking links go to the existing Gingr Pet Parent Portal.

## How it's built

No frameworks and no dependencies. A small Node script (`build.mjs`) wraps each page
in a shared header and footer and writes the finished site to `dist/`.

```
src/
  site.json       phone, text, address, booking link, site URL (edit once, used everywhere)
  layout.html     shared header, navigation, and footer
  styles.css      all styling (turquoise + lilac, Fraunces + Figtree)
  site.js         photo gallery arrows, phone menu
  prices.json     price list and membership plans (copy each year from the Service Price Spreadsheet);
                  the price tables and membership deposits, monthly payments, and savings are built from it
  pages/*.html    one file per page; first line holds the page title and description
img/              photos and logo
```

Build locally with Node 18 or newer:

```
node build.mjs
```

Then open `dist/index.html` in a browser.

## Placeholders

Anything still to be confirmed is written as `{{tbd:Label}}` and shows on the page as a
yellow highlighted note. Search for `tbd:` to find them all before launch.

## Cloudflare Pages settings

- Framework preset: None
- Build command: `node build.mjs`
- Build output directory: `dist`

If Cloudflare sets this up as a Worker (it asks for build, deploy, and
preview commands), use build `node build.mjs`, deploy `npx wrangler deploy`,
and preview `npx wrangler versions upload`. `wrangler.jsonc` tells it to
serve the `dist` folder. The Worker must be named `zenpaws-website`.

Cloudflare serves `services.html` at `/services` automatically.
`src/_headers` adds basic security headers, and `dist/sitemap.xml` is generated on each build.
