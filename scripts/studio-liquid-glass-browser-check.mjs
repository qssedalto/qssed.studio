import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { baseHead } from "../studio/ui-page.js";
import { osStyles } from "../studio/ui-styles.js";
import { globalSearchContent } from "../studio/ui-global-search.js";
import { studioLiquidGlassStyles } from "../studio/ui-liquid-glass.js";

const chrome = [process.env.CHROME_BINARY, "/usr/bin/google-chrome", "/usr/bin/chromium",
  "/opt/google/chrome/chrome"].filter(Boolean).find(existsSync);
if (!chrome) throw Error("Chromium required for Studio glass regression");
const tmp = mkdtempSync(path.join(tmpdir(), "studio-glass-"));
const stripScripts = value => value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
const runtime = `
  try {
    const style = selector => getComputedStyle(document.querySelector(selector));
    const dark = document.documentElement.dataset.theme === "dark";
    const control = style(".theme-toggle");
    const menu = style(".theme-menu-popover");
    const input = document.querySelector("#global-search-input");
    if (!CSS.supports("backdrop-filter", "blur(1px)")) throw Error("Backdrop filter unsupported");
    if (control.backgroundColor !== (dark ? "rgba(40, 40, 40, 0.62)" : "rgba(255, 255, 255, 0.6)"))
      throw Error("Control material does not match theme: " + control.backgroundColor);
    if (!menu.backdropFilter.includes("blur(24px)")) throw Error("Menu material missing");
    if (document.querySelector(".theme-toggle").getBoundingClientRect().width !== 44)
      throw Error("Control footprint changed");
    if (style(".global-search-filters button.is-active").backgroundColor !==
      (dark ? "rgba(70, 70, 70, 0.62)" : "rgba(236, 236, 240, 0.85)"))
      throw Error("Active filter material missing");
    document.querySelector("#global-search-toolbar").hidden = false;
    const before = style(".global-search-box").boxShadow;
    input.focus();
    if (document.activeElement !== input || style(".global-search-box").boxShadow === before)
      throw Error("Search focus treatment lost");
    document.body.dataset.glassQa = "PASS";
  } catch(error) {
    document.body.dataset.glassQa = "FAIL";
    document.body.dataset.glassError = error.message;
  }
`;
const fixture = theme => '<!doctype html><html class="compact-content-view" data-theme="' + theme + '"><head>' +
  stripScripts(baseHead("Glass test")) + osStyles() + studioLiquidGlassStyles() +
  '<style>*{transition:none!important;animation:none!important}</style></head>' +
  '<body class="os-shell"><div class="top-controls-zone"><div class="top-controls">' +
  '<details class="control-menu" open><summary class="theme-toggle">T</summary>' +
  '<div class="theme-menu-popover"><button class="theme-menu-item" aria-current="true">Theme</button></div>' +
  '</details></div></div><div class="os-layout"><aside class="os-sidebar">' +
  '<div class="os-nav-group is-active"><a class="os-nav-title" href="#">Search</a></div></aside>' +
  '<main class="os-main">' + stripScripts(globalSearchContent(false, "en-us")) +
  '</main></div><script>' + runtime + '</script></body></html>';
try {
  for (const width of [1440, 390]) for (const theme of ["light", "dark"]) {
    const name = width + "-" + theme;
    const html = path.join(tmp, name + ".html");
    writeFileSync(html, fixture(theme));
    const run = spawnSync(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu",
      "--disable-dev-shm-usage", "--no-first-run", "--window-size=" + width + ",900",
      "--virtual-time-budget=1500", "--dump-dom", "file://" + html],
      { encoding:"utf8", timeout:18000, maxBuffer:8000000 });
    assert.equal(run.status, 0, String(run.stderr).slice(-1000));
    const dom = String(run.stdout);
    assert(dom.includes('data-glass-qa="PASS"'), name + ": " +
      (dom.match(/data-glass-error="([^"]+)"/)?.[1] || "No PASS flag"));
    console.log("Studio glass " + name + " PASS");
  }
} finally { rmSync(tmp, {recursive:true,force:true}); }
