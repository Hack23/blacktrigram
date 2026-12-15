import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

const scriptPath = path.resolve(
  process.cwd(),
  "scripts/inject-cloudflare-analytics.mjs",
);

describe("Cloudflare Web Analytics HTML injection", () => {
  it("injects recursively into HTML files once and leaves other files alone", () => {
    const directory = mkdtempSync(
      path.join(os.tmpdir(), "cloudflare-analytics-"),
    );

    try {
      const nestedDirectory = path.join(directory, "nested");
      mkdirSync(nestedDirectory);
      writeFileSync(
        path.join(directory, "index.html"),
        "<html><head></head><body>Home</body></html>",
      );
      writeFileSync(
        path.join(nestedDirectory, "report.html"),
        "<html><head></head><body>Report</body></html>",
      );
      writeFileSync(path.join(directory, "notes.txt"), "unchanged");

      execFileSync(process.execPath, [scriptPath, directory]);
      execFileSync(process.execPath, [scriptPath, directory]);

      const beaconUrl = "https://static.cloudflareinsights.com/beacon.min.js";
      for (const htmlPath of [
        path.join(directory, "index.html"),
        path.join(nestedDirectory, "report.html"),
      ]) {
        const beaconCount =
          readFileSync(htmlPath, "utf8").split(beaconUrl).length - 1;
        expect(beaconCount).toBe(1);
      }
      expect(readFileSync(path.join(directory, "notes.txt"), "utf8")).toBe(
        "unchanged",
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("fails when an HTML file has no closing head tag", () => {
    const directory = mkdtempSync(
      path.join(os.tmpdir(), "cloudflare-analytics-"),
    );

    try {
      writeFileSync(
        path.join(directory, "invalid.html"),
        "<html><body></body></html>",
      );

      expect(() =>
        execFileSync(process.execPath, [scriptPath, directory]),
      ).toThrow();
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
