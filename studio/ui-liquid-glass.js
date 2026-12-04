/**
 * Studio navigation material pilot, adapted from Glisse 1.0.2
 * (https://github.com/0kzh/glisse/blob/main/src/styles.css).
 * Upstream copyright and MIT license: ui-liquid-glass.LICENSE.txt.
 * CSS material only; no React, SVG displacement or WebGL optical runtime.
 * Keep the existing layout, interactive elements, theme and accessibility.
 */
export function studioLiquidGlassStyles() {
  return `
  <style>
    @media (min-width:1051px) {
      body.os-shell {
        --studio-lg-sidebar: rgb(19 19 19 / 0.62);
        --studio-lg-glass: rgb(40 40 40 / 0.62);
        --studio-lg-edge: rgb(255 255 255 / 0.08);
        --studio-lg-selection: rgb(255 255 255 / 0.145);
        --studio-lg-shadow: rgb(0 0 0 / 0.38);
        --studio-lg-rim: rgb(255 255 255 / 0.13);
      }
      :root[data-theme="light"] body.os-shell {
        --studio-lg-sidebar: rgb(227 226 225 / 0.6);
        --studio-lg-glass: rgb(255 255 255 / 0.6);
        --studio-lg-edge: rgb(0 0 0 / 0.08);
        --studio-lg-selection: rgb(0 0 0 / 0.1);
        --studio-lg-shadow: rgb(25 25 35 / 0.12);
        --studio-lg-rim: rgb(255 255 255 / 0.72);
      }
      @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
        body.os-shell .os-layout > .os-sidebar {
          background: var(--studio-lg-sidebar);
          -webkit-backdrop-filter: blur(24px) saturate(150%);
          backdrop-filter: blur(24px) saturate(150%);
          border-color: var(--studio-lg-edge);
          box-shadow: inset 0 1px 0 var(--studio-lg-rim),
            inset 0 -1px 0 var(--studio-lg-edge), 0 14px 36px var(--studio-lg-shadow);
        }
        body.os-shell .os-sidebar .os-nav-group.is-active > .os-nav-title {
          background: linear-gradient(160deg,
            color-mix(in srgb, var(--studio-lg-selection) 75%, var(--primary) 8%),
            var(--studio-lg-glass));
          box-shadow: inset 0 0 0 1px var(--studio-lg-edge),
            inset 0 1px 0 var(--studio-lg-rim), 0 2px 8px var(--studio-lg-shadow);
          color: var(--primary);
        }
      }
      @media (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active) {
        body.os-shell .os-layout > .os-sidebar {
          background: var(--surface);
          -webkit-backdrop-filter: none;
          backdrop-filter: none;
          border-color: var(--border-strong);
          box-shadow: none;
        }
        body.os-shell .os-sidebar .os-nav-group.is-active > .os-nav-title {
          background: var(--surface-strong);
          box-shadow: none;
          outline: 1px solid var(--primary);
          outline-offset: -1px;
        }
      }
      @media (forced-colors: active) {
        body.os-shell .os-sidebar .os-nav-group.is-active > .os-nav-title {
          color: HighlightText;
          background: Highlight;
          outline-color: Highlight;
        }
      }
    }
  </style>`;
}
