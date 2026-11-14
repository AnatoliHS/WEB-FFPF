/* Homepage hero mosaic: one photo, resized at build time.
   Templates use {{ mosaic.url }} (a plain string), so no template tags end up inside style="". */
const path = require("path");
const Image = require("@11ty/eleventy-img");

const PHOTO = "home/girl-washing-pot.jpg";

module.exports = async () => {
  const metadata = await Image(path.join("src/photos", PHOTO), {
    widths: [2000],
    formats: ["jpeg"],
    outputDir: "dist/img/",
    urlPath: "/img/",
    sharpJpegOptions: { quality: 78, progressive: true },
    filenameFormat: (id, file, width, format) =>
      `${path.basename(file, path.extname(file))}-${id.slice(0, 6)}-${width}.${format}`,
  });
  return { photo: PHOTO, url: metadata.jpeg[0].url };
};
