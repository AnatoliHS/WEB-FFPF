const path = require("path");
const Image = require("@11ty/eleventy-img");
const { DateTime } = require("luxon");

const PHOTOS = "src/photos";

/* Responsive <picture> from an original in src/photos/.
   {% img "camps/surgery.jpg", "Alt text", "(min-width: 900px) 50vw, 100vw", "class", "eager" %} */
async function imgShortcode(src, alt = "", sizes = "100vw", cls = "", loading = "lazy", widths) {
  if (!src) return "";
  if (/^https?:/.test(src)) {
    return `<img src="${src}" alt="${alt}" loading="${loading}" decoding="async"${cls ? ` class="${cls}"` : ""}>`;
  }
  const metadata = await Image(path.join(PHOTOS, src), {
    widths: widths || [480, 960, 1600, 2400],
    formats: ["webp", "jpeg"],
    outputDir: "dist/img/",
    urlPath: "/img/",
    sharpJpegOptions: { quality: 78, progressive: true },
    sharpWebpOptions: { quality: 74 },
    filenameFormat: (id, file, width, format) =>
      `${path.basename(file, path.extname(file))}-${id.slice(0, 6)}-${width}.${format}`,
  });
  return Image.generateHTML(metadata, {
    alt,
    sizes,
    loading,
    decoding: "async",
    ...(cls ? { class: cls } : {}),
    ...(loading === "eager" ? { fetchpriority: "high" } : {}),
  });
}

/* Plain URL of one rendered size, for CSS backgrounds and og:image. */
async function imgUrl(src, width = 1600) {
  if (!src) return "";
  const metadata = await Image(path.join(PHOTOS, src), {
    widths: [width],
    formats: ["jpeg"],
    outputDir: "dist/img/",
    urlPath: "/img/",
    sharpJpegOptions: { quality: 78, progressive: true },
    filenameFormat: (id, file, w, format) =>
      `${path.basename(file, path.extname(file))}-${id.slice(0, 6)}-${w}.${format}`,
  });
  return metadata.jpeg[0].url;
}

module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/assets/favicon": "/" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  eleventyConfig.addWatchTarget("src/assets/");

  eleventyConfig.addGlobalData("layout", "base.njk");

  eleventyConfig.addNunjucksAsyncShortcode("img", imgShortcode);
  eleventyConfig.addLiquidShortcode("img", imgShortcode);
  eleventyConfig.addNunjucksAsyncShortcode("imgUrl", imgUrl);

  /* Dates: posts store an ISO date; format per language. */
  eleventyConfig.addFilter("date", (d, lang = "en", fmt = "d LLLL yyyy") =>
    DateTime.fromJSDate(new Date(d), { zone: "utc" }).setLocale(lang === "fr" ? "fr-CA" : "en-CA").toFormat(fmt)
  );
  eleventyConfig.addFilter("isoDate", (d) => DateTime.fromJSDate(new Date(d), { zone: "utc" }).toISODate());
  eleventyConfig.addFilter("year", (d) => new Date(d).getUTCFullYear());
  eleventyConfig.addFilter("byYear", (arr, y) => (arr || []).filter((p) => new Date(p.date).getUTCFullYear() == y));
  eleventyConfig.addFilter("num", (n, lang = "en") => new Intl.NumberFormat(lang === "fr" ? "fr-CA" : "en-CA").format(n));
  eleventyConfig.addFilter("pad2", (n) => String(n).padStart(2, "0"));
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("excerpt", (html = "", n = 180) => {
    const text = String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return text.length > n ? text.slice(0, n).replace(/\s+\S*$/, "") + "…" : text;
  });
  eleventyConfig.addFilter("ytId", (url = "") => {
    const m = String(url).match(/(?:embed\/|v=|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : url;
  });

  /* News, newest first, one collection per language. */
  const byLang = (lang) => (api) =>
    api.getFilteredByGlob("src/**/article/**/*.md")
      .filter((p) => (p.data.lang || "en") === lang)
      .sort((a, b) => b.date - a.date);
  eleventyConfig.addCollection("news_en", byLang("en"));
  eleventyConfig.addCollection("news_fr", byLang("fr"));

  return {
    dir: { input: "src", output: "dist", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};
