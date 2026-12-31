=== a4a Accessibility Toolbar ===
Contributors: hezyse
Tags: accessibility, accessibility toolbar, accessibility widget, a11y, wcag
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.7.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A lightweight, standalone accessibility toolbar for visitors: text size, spacing, contrast, readable fonts and more. An aid, not a compliance fix.

== Description ==

a4a Accessibility Toolbar adds a small, fully keyboard-operable "Accessibility" button to your site that lets visitors adjust how the page looks and reads to suit their own needs. It is self-contained, has no dependencies, loads no external scripts, and sends no data anywhere.

**Important: a toolbar does not make a website accessible.** Real accessibility is a property of the site itself — its structure, markup, contrast, keyboard operability and content. This toolbar is a helpful *extra* for visitors on top of an already-accessible site. It is not a compliance solution, and no toolbar or overlay can make a non-accessible site conform to WCAG or to a legal standard. The plugin says so plainly to both site owners and visitors.

= What visitors can adjust =

* **Text size** — 100% / 125% / 150% / 175% / 200% (per WCAG 1.4.4)
* **Line spacing** and **letter / word spacing**
* **Readable font** — swaps body text to a plainer typeface (icon fonts are left alone)
* **High contrast** and **inverted colours**
* **Grayscale**
* **Hide images** — shows each image's alt text in its place
* **Underline links**
* **Highlight headings**
* **Strong focus outline**
* **Big cursor** — large light or dark pointer
* **Reading guide** — a horizontal guide that follows the mouse, touch and keyboard focus
* **Stop animations**
* **Reset** — clears all adjustments

Each visitor's choices are remembered in their own browser (via `localStorage`) and re-applied on their next visit.

= Accessible by design =

* Opens from a real, named modal dialog; focus is trapped inside and returns to the trigger on close.
* Keyboard shortcut **Alt+A** opens and closes the toolbar from anywhere on the page (configurable, and can be turned off). Announced via `aria-keyshortcuts`.
* The button is at least 44×44px, keeps a 3:1 outline on both light and dark backgrounds, and is placed right after the page's "skip to content" link in the tab order.
* The toolbar's own interface is built to meet **WCAG 2.2 AA**.
* Works left-to-right and right-to-left, and follows the language of the page.
* The UI is rendered in a Shadow DOM so it never clashes with your theme's styles.

= Privacy =

The plugin makes **no external requests** and loads **no third-party code or fonts**. It sets **no cookies**. The only thing stored is the visitor's own preference set, kept locally in their browser. Nothing is sent to a4a, to WebDHM, or to any other server.

= Accessibility statement integration (optional) =

If you also publish an accessibility statement, the toolbar can link to it automatically from inside the dialog. It is detected on your site without configuration; you can override the target with the `a4atb_config` filter.

= Credit (optional, off by default) =

A small "Made accessible by a4a" credit line can be enabled in the settings. It is **off by default** and is never shown unless you choose to turn it on.

a4a is the web-accessibility brand of WebDHM.

== Installation ==

1. In your WordPress admin go to **Plugins → Add New → Upload Plugin**, choose the ZIP, and click **Install Now** (or install from the directory).
2. Activate the plugin through the **Plugins** screen.
3. The accessibility button appears on your site automatically.
4. Adjust the button's position and options under **Settings → Accessibility Toolbar**.

No setup is required for the toolbar to work — the settings page is only for fine-tuning.

== Frequently Asked Questions ==

= Does this plugin make my website accessible or legally compliant? =

No. No toolbar, widget or overlay can do that. Accessibility has to be built into the site itself — its HTML structure, contrast, keyboard operability and content. This toolbar is an aid for visitors on top of an accessible site, not a substitute for making the site accessible. Treat any product that claims "one line of code makes you compliant" with caution.

= Does it send any data to an external service? =

No. The plugin loads no external scripts or fonts, sets no cookies, and makes no outbound requests. A visitor's chosen settings are stored only in their own browser.

= Is there a keyboard shortcut? =

Yes — **Alt+A** opens and closes the toolbar from anywhere on the page. It can be reconfigured or disabled.

= Does it work with right-to-left languages such as Hebrew or Arabic? =

Yes. The toolbar supports RTL and LTR and follows the language of the page, not only the site locale. Hebrew is included; more languages can be added through WordPress's translation system.

= Where are the settings? =

Under **Settings → Accessibility Toolbar**. There you can set the button's position and other options.

= Is it really free? =

Yes. The toolbar is free and licensed under the GPL.

== Screenshots ==

1. The accessibility button on a live site.
2. The toolbar open, showing the adjustment controls.
3. High-contrast and large-text adjustments applied to a page.
4. The toolbar in Hebrew, right-to-left.

== Changelog ==

= 0.7.0 =
* The toolbar interface can now be translated into any language through translate.wordpress.org (Hebrew and English are included).
* Translations load only the visitor's own language instead of bundling every language into the script, so the file stays small no matter how many languages are added.

= 0.6.0 =
* Renamed internal function, option, transient, filter and settings names to a unique plugin prefix, per the WordPress.org plugin guidelines. Saved settings are migrated automatically on upgrade.
* Translations are now served through translate.wordpress.org.

= 0.5.3 =
* Button reliably placed after the theme's skip link even when scripts are printed early.
* Focused elements are kept clear of floating buttons and sticky layers.
* Fixes and refinements across the adjustment controls.

= 0.5.0 =
* Per-element text scaling for pixel-based (e.g. Elementor) sites, so script-placed and later-added content scale correctly.

= 0.3.0 =
* Expanded to a full set of adjustments grouped as Text, Colours & display, and Navigation & reading, including readable font, inverted colours, grayscale, hide images, highlight headings, big cursor and reading guide.

== Upgrade Notice ==

= 0.7.0 =
Leaner script and full multilingual support through translate.wordpress.org. No settings change.

= 0.6.0 =
Internal names updated for WordPress.org guideline compliance. Your saved settings are migrated automatically.

= 0.5.3 =
Improved button placement and focus handling. Recommended for all users.
