import { describe, it } from "node:test";
import assert from "node:assert/strict";
import robots from "../src/app/robots.ts";
import sitemap from "../src/app/sitemap.ts";
import manifest from "../src/app/manifest.ts";
import {
  absoluteUrl,
  buildListingJsonLd,
  buildPageMetadata,
  buildRootMetadata,
  buildSiteJsonLd,
  SITE_URL,
} from "../src/lib/seo.ts";
import {
  activeProperties,
  getWorkflowStatus,
  MARKETPLACE_PROPERTIES,
} from "../src/lib/marketplace.ts";
import { isListingPubliclyVisible } from "../src/lib/listing-workflow.ts";

describe("YuTara SEO & Search Discoverability", () => {
  it("resolves canonical domain to https://yutara.xyz by default", () => {
    assert.equal(SITE_URL, "https://yutara.xyz");
    assert.equal(absoluteUrl("/"), "https://yutara.xyz");
    assert.equal(absoluteUrl("/about"), "https://yutara.xyz/about");
  });

  it("root metadata leads with YuTara brand name, OpenGraph, and canonical URL", () => {
    const meta = buildRootMetadata();
    assert.equal(meta.metadataBase?.toString(), "https://yutara.xyz/");
    assert.ok(
      typeof meta.title === "object" &&
        meta.title !== null &&
        "default" in meta.title &&
        meta.title.default.startsWith("YuTara"),
    );
    assert.equal(meta.alternates?.canonical, "/");
    assert.ok(Array.isArray(meta.keywords) && meta.keywords.includes("Yutara"));
    assert.ok(Array.isArray(meta.keywords) && meta.keywords.includes("YuTara"));
  });

  it("buildPageMetadata sets canonical and noIndex cleanly", () => {
    const publicMeta = buildPageMetadata({
      title: "About YuTara",
      description: "About YuTara in Panabo City.",
      path: "/about",
    });
    assert.equal(publicMeta.alternates?.canonical, "/about");
    assert.equal(
      typeof publicMeta.robots === "object" && publicMeta.robots !== null
        ? publicMeta.robots.index
        : null,
      true,
    );

    const privateMeta = buildPageMetadata({
      title: "Dashboard",
      description: "Private dashboard.",
      path: "/dashboard",
      noIndex: true,
    });
    assert.equal(
      typeof privateMeta.robots === "object" && privateMeta.robots !== null
        ? privateMeta.robots.index
        : null,
      false,
    );
  });

  it("robots.txt exposes sitemap and disallows internal/auth routes", () => {
    const result = robots();
    assert.equal(result.sitemap, "https://yutara.xyz/sitemap.xml");
    assert.equal(result.host, "https://yutara.xyz");
    const ruleList = Array.isArray(result.rules) ? result.rules : [result.rules];
    const wildcardRule = ruleList.find((r) => r.userAgent === "*");
    assert.ok(wildcardRule);
    const disallow = Array.isArray(wildcardRule.disallow)
      ? wildcardRule.disallow
      : [wildcardRule.disallow];
    assert.ok(disallow.includes("/api/"));
    assert.ok(disallow.includes("/agency"));
    assert.ok(disallow.includes("/dashboard"));
    assert.ok(disallow.includes("/login"));
  });

  it("sitemap.xml includes public pages and ONLY publicly published listings", () => {
    const entries = sitemap();
    const urls = new Set(entries.map((entry) => entry.url));

    assert.ok(urls.has("https://yutara.xyz"));
    assert.ok(urls.has("https://yutara.xyz/marketplace/map"));
    assert.ok(urls.has("https://yutara.xyz/about"));
    assert.ok(urls.has("https://yutara.xyz/services"));
    assert.ok(urls.has("https://yutara.xyz/contact"));

    const expectedPublished = activeProperties.filter((item) =>
      isListingPubliclyVisible({ workflowStatus: getWorkflowStatus(item) }),
    );
    assert.equal(expectedPublished.length, 17);
    for (const listing of expectedPublished) {
      assert.ok(urls.has(`https://yutara.xyz/marketplace/${listing.id}`));
    }

    const unpublished = MARKETPLACE_PROPERTIES.filter(
      (item) =>
        !isListingPubliclyVisible({ workflowStatus: getWorkflowStatus(item) }),
    );
    assert.ok(unpublished.length > 0);
    for (const hidden of unpublished) {
      assert.ok(
        !urls.has(`https://yutara.xyz/marketplace/${hidden.id}`),
        `Unpublished listing ${hidden.id} must never appear in sitemap.xml`,
      );
    }
  });

  it("JSON-LD graph identifies YuTara / Yutara brand, Panabo City, and SearchAction", () => {
    const graph = buildSiteJsonLd()["@graph"];
    const org = graph.find((node) => node["@type"] === "Organization");
    const site = graph.find((node) => node["@type"] === "WebSite");

    assert.ok(org && org.name === "YuTara");
    assert.ok(
      "alternateName" in org &&
        Array.isArray(org.alternateName) &&
        org.alternateName.includes("Yutara"),
    );
    assert.ok(site && site.url === "https://yutara.xyz");
    assert.ok(
      "potentialAction" in site &&
        site.potentialAction?.target?.urlTemplate.includes("?view=marketplace&q="),
    );
  });

  it("listing JSON-LD builds BreadcrumbList + Place without false live Offer claims", () => {
    const sample = activeProperties[0];
    const jsonLd = buildListingJsonLd(sample);
    const types = jsonLd["@graph"].map((node) => node["@type"]);
    assert.ok(types.includes("BreadcrumbList"));
    assert.ok(types.includes("WebPage"));
    assert.ok(!types.includes("Offer"));
  });

  it("root metadata declares stable Google-compliant 48px/96px/192px YuTara favicons", () => {
    const meta = buildRootMetadata();
    const icons = meta.icons as {
      icon?: Array<{ url: string; sizes?: string }>;
      apple?: Array<{ url: string; sizes?: string }>;
    };
    assert.ok(Array.isArray(icons?.icon));
    const urls = icons.icon.map((i) => i.url);
    assert.ok(urls.includes("/favicon-48x48.png"));
    assert.ok(urls.includes("/favicon-96x96.png"));
    assert.ok(urls.includes("/icon-192.png"));
    assert.ok(urls.includes("/favicon.ico"));
    assert.ok(!icons.icon.some((i) => i.sizes === "16x16"));
  });

  it("web manifest exposes YuTara branding and square YuTara icons", () => {
    const m = manifest();
    assert.equal(m.short_name, "YuTara");
    assert.equal(m.start_url, "/");
    assert.ok(Array.isArray(m.icons) && m.icons.length >= 4);
    const srcs = m.icons.map((i) => i.src);
    assert.ok(srcs.includes("/yutara-icon.svg"));
    assert.ok(srcs.includes("/icon-192.png"));
    assert.ok(srcs.includes("/icon-512.png"));
    assert.ok(srcs.includes("/favicon.ico"));
  });
});
