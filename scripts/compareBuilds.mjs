import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";

const [before, after] = [".migration-baseline", "dist"];

const pages = (root) =>
  readdirSync(root, { recursive: true })
    .filter((file) => /\.(html|xml)$/.test(file))
    .sort();

const read = (root, file) => {
  const text = readFileSync(path.join(root, file), "utf8");
  if (!file.endsWith(".html")) return text;
  return cheerio.load(text)("main").html() ?? "";
};

let differences = 0;
for (const file of new Set([...pages(before), ...pages(after)])) {
  const missing = [before, after].filter(
    (root) => !existsSync(path.join(root, file)),
  );
  if (missing.length) console.log(`only one build has ${file}`);
  else if (read(before, file) !== read(after, file))
    console.log(`differs: ${file}`);
  else continue;
  differences++;
}
console.log(`${differences} differences`);
