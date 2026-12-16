# [danieltse.org](https://danieltse.org/)

I’m Daniel Tse. I write code in Sydney. My first computer was a 486.

When I saw *The Matrix*, I wanted to know what those falling numbers meant. In [my 486 room](https://danieltse.org/), you can click the rain outside the window and decode it.

<a href="https://danieltse.org/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/room/night.webp">
    <img src="public/room/day.webp" alt="Enter the pixel art room overlooking Sydney Harbour, with a 486, a notebook and a cassette deck on the desk">
  </picture>
</a>

Choose **Explore** to see what you can click, or type `help` at the prompt. On a phone, swipe between the window, the 486 and the tape deck.

Open [my notebook](https://danieltse.org/notebook/) for the latest articles, browse the [floppy disks](https://danieltse.org/topics/) for AI agents, JVM performance and cloud delivery, or click the coffee mug for a random read.

[All writing](https://danieltse.org/articles/) · [Projects](https://danieltse.org/projects/) · [About](https://danieltse.org/about/) · [RSS](https://danieltse.org/feed.xml)

## Inside the room

Astro builds the site as static HTML. The [desk objects](src/pages/index.astro) are links and buttons positioned over [day and night artwork](public/room/) with [CSS](src/styles/room.css). The [room script](src/lib/room.ts) handles the terminal commands, hints and camera movement.

The cassette plays *Harbour Static*, an [eight-bar piano loop](src/lib/mixtape.ts) written in TypeScript. The browser synthesises each note with the Web Audio API.

## Run locally

Use Node.js 22.23.4 or newer with npm. Install the dependencies and start Astro from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL Astro prints. To preview the production site, check the source, build into `dist/` and serve the result locally.

```sh
npm run check
npm run build
npm run preview
```

## Writing and projects

Add Markdown or MDX files to [articles](src/content/articles/), [notes](src/content/notes/) or [projects](src/content/projects/). The [collection schemas](src/content.config.ts) define the frontmatter for each. [Site settings](src/config/site.ts) include the author, profile links and featured articles.

- [Writing](src/pages/articles/index.astro) lists articles and notes newest first. The [notebook](src/pages/notebook.astro) picks up the four latest articles automatically.
- The disks on **By topic** use [curated lists](src/config/topics.ts). Add slugs in reading order. Each must point to a published article or a published project with a detail page, or the build fails.
- Publish new articles here before syndicating them to Medium. For older Medium imports, keep the original URL in `canonicalUrl` and add a dated `archiveNote` to put the original example in context. If you set `mediumUrl` on an import, it must match the canonical URL.

**This repository is public.** Setting `draft: true` hides an entry from the generated site. Its source and Git history remain public.

## Hosting and analytics

The [GitHub Pages workflow](.github/workflows/deploy.yml) builds and publishes `dist/` on pushes to `master`. [CNAME](public/CNAME) contains the custom domain.

GoatCounter is optional. Leave `PUBLIC_GOATCOUNTER_CODE` unset to omit the analytics script. To enable it on Pages, set that repository variable to the GoatCounter subdomain prefix. Keep the dashboard private and individual pageviews disabled. See the [event definitions](src/config/analytics.ts) and [privacy page](https://danieltse.org/privacy/).
