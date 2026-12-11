// Draws the extension icon as SVG from a color theme: a few lines of code as
// thin bars, colored as the theme colors each kind of token.
//
// Usage: node scripts/icon.mjs <theme.json> | rsvg-convert -o icon.png

import { readFileSync } from "node:fs";

const theme = JSON.parse(readFileSync(process.argv[2], "utf8"));

const roles = {
  comment: "comment.block",
  keyword: "storage.type",
  name: "entity.name.function",
  variable: "variable.other",
  string: "string.quoted",
  number: "constant.numeric",
  punct: "punctuation.separator",
};

// [indent, [role, width], ...] in grid units, segments one gap apart.
const lines = [
  [0, ["comment", 36]],
  [0, ["comment", 52]],
  [0, ["comment", 22]],
  [0],
  [0, ["keyword", 8], ["name", 26], ["punct", 2]],
  [4, ["keyword", 6], ["variable", 14], ["string", 22]],
  [4, ["keyword", 10], ["name", 12], ["number", 4]],
  [4, ["keyword", 8], ["variable", 20]],
  [0, ["punct", 2]],
];

// Every edge falls on a multiple of `unit`, so the icon stays pixel-sharp
// when scaled down to 128 and 64 pixels.
const unit = 4;
const size = 64;
const radius = 9;
const gap = 2;
const bar = 2;
const pitch = 6;

const background = theme.colors["editor.background"];
const foreground = theme.colors["editor.foreground"];

const lineWidth = ([indent, ...segments]) =>
  segments.reduce((w, [, width]) => w + width + gap, indent) - gap;
const left = Math.floor((size - Math.max(...lines.map(lineWidth))) / 2);
const top = Math.floor((size - (lines.length - 1) * pitch - bar) / 2);

const bars = lines.flatMap(([indent, ...segments], row) => {
  let x = left + indent;
  return segments.map(([role, width]) => {
    const rect = `<rect x="${x * unit}" y="${(top + row * pitch) * unit}" width="${width * unit}" height="${bar * unit}" fill="${tokenColor(roles[role])}"/>`;
    x += width + gap;
    return rect;
  });
});

const px = size * unit;
console.log(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">
  <rect x="${unit / 2}" y="${unit / 2}" width="${px - unit}" height="${px - unit}" rx="${radius * unit}" fill="${background}" stroke="${mix(background, foreground, 0.15)}" stroke-width="${unit}"/>
  ${bars.join("\n  ")}
</svg>`);

// The foreground of the most specific rule matching `scope`, as TextMate
// picks it: longest matching selector, later rules win ties.
function tokenColor(scope) {
  let color = foreground;
  let best = -1;
  for (const rule of theme.tokenColors) {
    const fg = rule.settings?.foreground;
    if (!fg || !rule.scope) continue;
    for (const selector of [rule.scope].flat().flatMap((s) => s.split(","))) {
      const [include, exclude] = selector.split(" - ").map((s) => s.trim());
      if (exclude && matches(exclude, scope)) continue;
      if (matches(include, scope) && include.length >= best) {
        color = fg;
        best = include.length;
      }
    }
  }
  return color;
}

function matches(selector, scope) {
  return scope === selector || scope.startsWith(selector + ".");
}

function mix(a, b, t) {
  const [ra, ga, ba] = rgb(a);
  const [rb, gb, bb] = rgb(b);
  const channel = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${channel(ra, rb)}${channel(ga, gb)}${channel(ba, bb)}`;
}

function rgb(hex) {
  let h = hex.slice(1);
  if (h.length <= 4) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
