import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const analyticsBeacon =
  "<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"8146c28c4cb84e7bb16c55062439292d\"}'></script><!-- End Cloudflare Web Analytics -->";

async function collectHtmlFiles(directory, files = []) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectHtmlFiles(entryPath, files);
    } else if (entry.isFile() && /\.html$/i.test(entry.name)) {
      files.push(entryPath);
    }
  }

  return files;
}

const targetDirectory = path.resolve(process.argv[2] ?? "docs");
const htmlFiles = await collectHtmlFiles(targetDirectory);
let updatedCount = 0;

for (const htmlFile of htmlFiles) {
  const html = await readFile(htmlFile, "utf8");
  if (html.includes("https://static.cloudflareinsights.com/beacon.min.js")) {
    continue;
  }

  const closingHead = /<\/head\s*>/i.exec(html);
  if (closingHead === null) {
    throw new Error(
      `Cannot inject analytics into HTML without a head: ${htmlFile}`,
    );
  }

  const updatedHtml = [
    html.slice(0, closingHead.index),
    `    ${analyticsBeacon}\n`,
    html.slice(closingHead.index),
  ].join("");
  await writeFile(htmlFile, updatedHtml, "utf8");
  updatedCount += 1;
}

console.log(
  `Cloudflare Web Analytics added to ${updatedCount} of ${htmlFiles.length} HTML files in ${targetDirectory}`,
);
