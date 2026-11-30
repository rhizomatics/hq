---
group: general
summary: "The org's brand and HQ's kept apart, logo names and sizes from Home Assistant's, and what every website must have."
---

# Branding

## Two brands: the org's and HQ's

HQ is a product; the org whose HQ it is owns the site. Their brands are kept apart (decided 2026-11-30):

- **The org's** is in `brand/` (`[org] brand` in `hq.toml` names another folder). It is the logo on the HQ site's home page
  and the site's header icon, favicon, home-screen icon and social preview.
- **HQ's** is in `assets/`, the same in every HQ. It stands in for the org's only where `brand/` has no icon or logo.
- **Badges**: `operated by hq`, small and on the HQ site's home page only, says what runs the site. `managed by hq` is for
  the managed products (READMEs and websites, below), never for the HQ site itself.

## Logos

Names and sizes follow [Home Assistant's brands](https://contributors.home-assistant.io/core/integrations/brands) by
default, for the org and for any product whose platform doesn't say otherwise. PNG, transparent, trimmed:

| File | Size | With `@2x` before `.png` (hDPI) |
| --- | --- | --- |
| `icon.png`, `dark_icon.png` | 256x256 | 512x512 |
| `logo.png`, `dark_logo.png` | shortest side 128 to 256 | shortest side 256 to 512 |

The plain names are for light backgrounds and `dark_` ones for dark; an org provides both icons, so the site's header,
home page and favicon switch with the reader's light or dark mode. Only `icon.png` is strictly needed:
a missing logo uses the icon, and a missing dark version the light one. `mise run check-hq` checks the names and sizes
in `brand/`.

Follow Platform branding rules

- https://contributors.home-assistant.io/core/integrations/brands
- https://signalk.org/signalk-plugin-registry/guide.html

The `branding/` folder is an import from before this policy, not a pattern to follow.

Application logos should have a consistent theme and colour set, drawing on similar colours from the dark mode icon. Exemplars for this are the `camera_autonotify`,`appliance_autonotify` and `signalk-bluetti-plugin` repos


## Technical

All websites will have:

- Sitemap
  - Registered with both Google Search Console and Bing
- LLMs text, basic and full
- FavIcon
- Apple Touch Icon
- robots.txt, allowing search
- 'Managed by HQ' badge with link to hq.rhizomatics.org.uk (the HQ site itself has 'operated by HQ' instead)
- Products in Sailing line will have a Boat Tech Directory badge