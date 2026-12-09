/**
 * Studio navigation and control materials, adapted from Glisse.
 * https://github.com/0kzh/glisse/blob/main/src/styles.css
 * Upstream copyright and MIT license: ui-liquid-glass.LICENSE.txt.
 * CSS material only; no React, SVG displacement or WebGL optical runtime.
 * Scope to Studio shell; preserve the native controls, layout and focus.
 */
export function studioLiquidGlassStyles() {
  return `
  <style>
    body.os-shell {
      --studio-lg-sidebar: rgb(19 19 19 / 0.62);
      --studio-lg-glass: rgb(40 40 40 / 0.62);
      --studio-lg-glass-active: rgb(70 70 70 / 0.62);
      --studio-lg-edge: rgb(255 255 255 / 0.08);
      --studio-lg-selection: rgb(255 255 255 / 0.145);
      --studio-lg-shadow: rgb(0 0 0 / 0.38);
      --studio-lg-rim: rgb(255 255 255 / 0.13);
      --studio-lg-menu: rgb(28 28 31 / 0.94);
      --studio-lg-field: rgb(110 110 110 / 0.35);
    }
    :root[data-theme="light"] body.os-shell {
      --studio-lg-sidebar: rgb(227 226 225 / 0.6);
      --studio-lg-glass: rgb(255 255 255 / 0.6);
      --studio-lg-glass-active: rgb(236 236 240 / 0.85);
      --studio-lg-edge: rgb(0 0 0 / 0.08);
      --studio-lg-selection: rgb(0 0 0 / 0.1);
      --studio-lg-shadow: rgb(25 25 35 / 0.12);
      --studio-lg-rim: rgb(255 255 255 / 0.72);
      --studio-lg-menu: rgb(250 250 252 / 0.94);
      --studio-lg-field: rgb(252 252 252 / 0.5);
    }
    @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      @media (min-width:1051px) {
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
      body.os-shell .top-controls :is(.theme-toggle,.language-toggle,.aertex-account-button) {
        background: var(--studio-lg-glass);
        border-color: var(--studio-lg-edge);
        -webkit-backdrop-filter: blur(18px) saturate(150%);
        backdrop-filter: blur(18px) saturate(150%);
        box-shadow: inset 0 1px 0 var(--studio-lg-rim), 0 3px 12px var(--studio-lg-shadow);
      }
      @media (hover:hover) {
        body.os-shell .top-controls :is(.theme-toggle,.language-toggle,.aertex-account-button):hover {
          background: var(--studio-lg-glass-active);
        }
      }
      body.os-shell .top-controls :is(.language-menu-popover,.theme-menu-popover,.aertex-account-menu) {
        background: var(--studio-lg-menu);
        border-color: var(--studio-lg-edge);
        -webkit-backdrop-filter: blur(24px) saturate(150%);
        backdrop-filter: blur(24px) saturate(150%);
        box-shadow: inset 0 1px 0 var(--studio-lg-rim), 0 14px 36px var(--studio-lg-shadow);
      }
      body.os-shell .top-controls :is(.language-menu-item,.theme-menu-item)[aria-current="true"] {
        background: var(--studio-lg-selection);
      }
      body.os-shell .global-search-shell .global-search-box:not(:focus-within) {
        background: var(--studio-lg-field);
        box-shadow: inset 0 0 0 1px var(--studio-lg-edge),
          inset 0 1px 0 var(--studio-lg-rim);
      }
      body.os-shell .global-search-shell .global-search-toolbar {
        background: var(--studio-lg-selection);
        box-shadow: inset 0 0 0 1px var(--studio-lg-edge);
      }
      body.os-shell .global-search-shell .global-search-filters button.is-active {
        background: var(--studio-lg-glass-active)!important;
        box-shadow: inset 0 1px 0 var(--studio-lg-rim),
          inset 0 0 0 1px var(--studio-lg-edge), 0 1px 3px var(--studio-lg-shadow)!important;
      }
    }
    @media (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active) {
      @media (min-width:1051px) {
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
      body.os-shell .top-controls :is(.theme-toggle,.language-toggle,.aertex-account-button,
          .language-menu-popover,.theme-menu-popover,.aertex-account-menu) {
        background: var(--surface);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        border-color: var(--border-strong);
        box-shadow: none;
      }
      body.os-shell .top-controls :is(.language-menu-item,.theme-menu-item)[aria-current="true"] {
        background: var(--surface-strong);
        outline: 1px solid var(--border-strong);
        outline-offset: -1px;
      }
      body.os-shell .global-search-shell .global-search-box:not(:focus-within),
      body.os-shell .global-search-shell .global-search-toolbar {
        background: var(--surface);
        box-shadow: inset 0 0 0 1px var(--border-strong);
      }
      body.os-shell .global-search-shell .global-search-filters button.is-active {
        background: var(--surface-strong)!important;
        box-shadow: none!important;
        outline: 1px solid var(--primary);
        outline-offset: -1px;
      }
    }
    @media (forced-colors: active) {
      body.os-shell .os-sidebar .os-nav-group.is-active > .os-nav-title,
      body.os-shell .top-controls :is(.language-menu-item,.theme-menu-item)[aria-current="true"],
      body.os-shell .global-search-shell .global-search-filters button.is-active {
        color: HighlightText!important;
        background: Highlight!important;
        outline-color: Highlight;
      }
    }
  </style>`;
}
