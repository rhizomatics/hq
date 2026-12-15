---
group: general
summary: Where an app's translations live, keeping languages in step, and spell checking without flagging other languages.
---

# Translations

**Scope:** every project with user-facing text in more than one language. The Home Assistant specifics are in
[Home Assistant Alignment](./hass-alignment.md#translations).

Exemplar: `appliance_autonotify`.

## Where texts live

- English is the source. Every other language is a translation of it.
- Texts go in the platform's translation files wherever it has them, such as a Home Assistant component's
  `translations/<language>.json`, with `en.json` as the source.
- Texts the code puts together, which the platform's translations can't reach, such as notification messages or
  button titles, go in per-language tables, keyed by language, in one module (`const.py` in the exemplar):
  - English is always the first entry, so the spell-check markers below can leave it checked.
  - Look a language up by its prefix (`zh` for `zh-Hans`) and fall back to English, through one helper
    (`translated()` in the exemplar).
- Don't translate what reads the same in every language: percentages, units, entity IDs, product and integration
  names, and placeholders such as `{name}`. A choice whose labels are plain values, such as `2%`, `5%` and `10%`, needs
  no translation at all.

## Keeping languages in step

- A change to user-facing text changes every language in the same pull request. If any are left behind, the pull
  request says which.
- Say in the pull request which translations were machine-written or written by an agent, so a native speaker can
  review them. Don't present them as reviewed.
- Keep every placeholder of the English text in each translation, and check that the translation files still parse.

## Spell checking

`codespell` (see [Project Standards](./project_standards.md)) knows only English. Its dictionaries are lists of common
English misspellings, so in another language it misses real typos and flags correct words that look like English
misspellings, such as German *Ende*, French *Pris* or Spanish *posible*. <!-- codespell:ignore -->

- **Translation files**: skip them, with `skip` in `[tool.codespell]`, for example `skip = "*.json"`.
- **Per-language tables in code**: put a pair of marker comments around every language but English, so English stays
  checked:

  ```python
  STUCK_MESSAGES: Final[dict[str, str]] = {
      "en": "{name} needs help",
      # every language but English, which codespell knows nothing of: codespell:ignore-begin
      "de": "{name} braucht Hilfe",
      "fr": "{name} a besoin d'aide",
      # codespell:ignore-end
  }
  ```

  and skip what's between them in `pyproject.toml`:

  ```toml
  [tool.codespell]
  # the other languages of the texts in code, between these comments, since codespell knows only English
  ignore-multiline-regex = 'codespell:ignore-begin *\n.*?# codespell:ignore-end *\n'
  ```

  The `.*?` must stay non-greedy, or it skips everything from the first table's markers to the last table's, English
  code included. A new table needs its own markers.
- **Never** add another language's words to `ignore-words-list`: that hides the same words as typos in English. The
  word `te`, for example, is a real typo for *the* or *to*. <!-- codespell:ignore -->
- Codespell doesn't check translations, so it's no substitute for review. Where a project wants translations checked
  as well, use a spell checker with a dictionary for each language, such as Hunspell or LanguageTool, run on its own
  over the translation files. A native speaker's review catches more.
