import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync("assets/editorial-instrument.css", "utf8");
const pages = {
  "index.html": ["/ecosistema/", "/ventures/", "/vilanova-ai-media/", "#ai-solutions", "/network/", "/id/", "/formacion/"],
  "ecosistema/index.html": ["/ecosistema/", "/ventures/", "/vilanova-ai-media/", "/#ai-solutions", "/network/"],
  "ventures/index.html": ["/ecosistema/", "/ventures/", "/vilanova-ai-media/", "/#ai-solutions", "/network/"],
  "vilanova-ai-media/index.html": ["/ecosistema/", "/ventures/", "/vilanova-ai-media/", "/#ai-solutions", "/network/"],
  "network/index.html": ["/ecosistema/", "/ventures/", "/vilanova-ai-media/", "/#ai-solutions", "/network/"]
};
const labels = [
  "THE ECOSYSTEM",
  "VENTURES",
  "VILANOVA AI MEDIA",
  "VILANOVA AI SOLUTIONS",
  "NETWORK"
];

for (const [path, expectedHrefs] of Object.entries(pages)) {
  const html = readFileSync(path, "utf8");
  assert.ok(html.includes('href="/assets/editorial-instrument.css"'),
    path + " must load the shared editorial stylesheet");
  const nav = html.match(/<nav\b[^>]*aria-label="Primary navigation"[^>]*>([\s\S]*?)<\/nav>/i);
  assert.ok(nav, path + " must expose the approved primary navigation");
  const links = [...nav[1].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map(([, href, label]) => ({
      href,
      label: label.replace(/<[^>]*>/g, "").trim()
    }));
  const expectedLabels = path === "index.html" ? [...labels, "VILANOVA ID®", "FORMACIÓN 2027"] : labels;
  assert.deepEqual(links.map(link => link.label), expectedLabels,
    path + " must preserve the approved navigation labels and order");
  assert.deepEqual(links.map(link => link.href), expectedHrefs,
    path + " must preserve the approved destinations");
  assert.ok(!/href="#contact"|id="contact"/i.test(html),
    path + " must not reintroduce CONTACT");
}

const tabletStart = css.indexOf("@media (max-width: 980px)");
const mobileStart = css.indexOf("@media (max-width: 760px)", tabletStart);
const narrowStart = css.indexOf("@media (max-width: 360px)", mobileStart);
assert.ok(tabletStart >= 0 && mobileStart > tabletStart && narrowStart > mobileStart,
  "Tablet, mobile and narrow-phone navigation rules must appear in responsive order");
const tabletRules = css.slice(tabletStart, mobileStart);
const mobileRules = css.slice(mobileStart, narrowStart);
const narrowRules = css.slice(narrowStart);

for (const required of [
  "header .language-switch",
  "order: 2",
  "header nav",
  "order: 3",
  "width: 100%",
  "header .midnight-countdowns",
  "order: 4"
]) assert.ok(tabletRules.includes(required),
  "Tablet navigation must include " + required);

for (const required of [
  "display: grid",
  "grid-template-columns: repeat(2, minmax(0, 1fr))",
  "min-height: 42px",
  "font-size: 9px",
  "white-space: normal",
  "overflow-wrap: anywhere",
  "overflow: visible"
]) assert.ok(mobileRules.includes(required),
  "Mobile navigation must include " + required);

assert.ok(narrowRules.includes("font-size: 8px") &&
  narrowRules.includes("letter-spacing: .04em"),
  "Very narrow phones must receive a compact but readable navigation scale");

console.log("GLOBAL NAVIGATION TESTS PASSED — five shared destinations plus homepage registration and training links, shared stylesheet, tablet hierarchy, two-column mobile layout, 42px touch targets and narrow-phone adjustments.");
