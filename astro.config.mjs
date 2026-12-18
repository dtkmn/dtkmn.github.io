import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { readdirSync, readFileSync } from "node:fs";

const site = "https://danieltse.org";
const siteOrigin = new URL(site).origin;
const articleContentDir = new URL("./src/content/articles/", import.meta.url);
const redirects = {
  "/projects/spring-boot-playground": "/projects/java-seedworks/",
};
const redirectOnlyUrls = new Set([
  new URL("/projects/quarkus-adtech-demo/", site).href,
  ...Object.keys(redirects).map((path) => new URL(path + "/", site).href),
]);

function frontmatterValue(frontmatter, field) {
  return frontmatter
    .match(new RegExp(`^${field}:\\s*(.+)$`, "mu"))?.[1]
    ?.trim()
    .replace(/^["']|["']$/gu, "");
}

function normalizeCanonicalUrl(url) {
  const canonicalUrl = new URL(url, site);
  canonicalUrl.hash = "";
  canonicalUrl.search = "";
  return canonicalUrl.toString();
}

function externalCanonicalPostUrls() {
  return readdirSync(articleContentDir)
    .filter((filename) => filename.endsWith(".mdx"))
    .flatMap((filename) => {
      const source = readFileSync(new URL(filename, articleContentDir), "utf8");
      const frontmatter = source.match(/^---\n([\s\S]*?)\n---/u)?.[1] ?? "";
      const slug = filename.replace(/\.mdx$/u, "");
      const localUrl = new URL(`/posts/${slug}/`, site).href;
      const canonicalValue = frontmatterValue(frontmatter, "canonicalUrl");

      if (!canonicalValue) {
        return [];
      }

      const canonicalUrl = normalizeCanonicalUrl(canonicalValue);

      if (canonicalUrl === localUrl) {
        return [];
      }

      if (new URL(canonicalUrl).origin === siteOrigin) {
        throw new Error(
          `${filename} sets canonicalUrl to another danieltse.org URL (${canonicalUrl}). Use a redirect-only route or remove the canonicalUrl.`,
        );
      }

      if (!frontmatterValue(frontmatter, "archiveNote")) {
        throw new Error(`${filename} uses an external canonicalUrl without an archiveNote.`);
      }

      const mediumUrl = frontmatterValue(frontmatter, "mediumUrl");
      if (mediumUrl && normalizeCanonicalUrl(mediumUrl) !== canonicalUrl) {
        throw new Error(`${filename} has mediumUrl and canonicalUrl pointing at different URLs.`);
      }

      return [localUrl];
    });
}

const excludedSitemapUrls = new Set([...redirectOnlyUrls, ...externalCanonicalPostUrls()]);
let hasPublishedNotes = false;

export default defineConfig({
  site,
  redirects,
  integrations: [
    mdx(),
    {
      name: "notes-sitemap",
      hooks: {
        "astro:build:done"({ assets }) {
          // Check the note pages Astro actually built before the sitemap runs.
          hasPublishedNotes = Boolean(assets.get("/notes/[slug]")?.length);
        },
      },
    },
    sitemap({
      customPages: [
        new URL("/rtb-ingress-benchmark/", site).href,
        new URL("/rtb-ingress-benchmark/history/", site).href,
        new URL("/rtb-ingress-benchmark/methodology/", site).href,
      ],
      filter(page) {
        const { pathname } = new URL(page);
        if (pathname === "/notes/") return hasPublishedNotes;
        return !excludedSitemapUrls.has(page) && !pathname.startsWith("/tag/");
      },
    }),
  ],
  markdown: {
    shikiConfig: {
      theme: "github-dark-default",
      wrap: true,
    },
  },
});
