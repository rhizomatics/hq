# Starlight dev server

How to set up an Astro Starlight docs site, and a product's own preview server if it has one, so that:

- they can be started, stopped and checked from the repo root
- you can open them from a browser on another machine, using the dev host's name
- that host name stays out of the repo

It is written for sites in `site/` of a product repo, as `policies/docs_toolchain.md` describes. Replace
`<dev-host>` with the name your browser uses to reach the machine running the server. Keep the real
name in your own environment, never in a committed file.

## 1. Root scripts that use the site's own Astro

Astro is a dependency of `site/` only, so `astro` isn't on the PATH from the repo root. A bare
`astro dev stop` fails with `astro: not found`. Astro 7 keeps one dev server per project running in
the background. `npm run docs:dev` exits straight away with `Dev server already running` while one is up,
so a stop command matters. Add to the root `package.json`:

```json
"docs:dev": "npm --prefix site run dev -- --host",
"docs:stop": "npm --prefix site run astro -- dev stop",
"docs:status": "npm --prefix site run astro -- dev status",
"docs:logs": "npm --prefix site run astro -- dev logs",
```

`site/package.json` needs `"astro": "astro"` in its scripts, which the Starlight template already has.

## 2. Allowed hosts from the environment

Vite's dev server answers only to `localhost` and IP addresses. Browsing it by a host name gets
`Blocked request. This host ("<dev-host>") is not allowed`. Don't add the name to `server.allowedHosts`
in the config. Read it from `DOCS_ALLOWED_HOSTS`, a comma-separated list, in `site/astro.config.mjs`:

```js
function allowedHosts() {
  return (process.env.DOCS_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
}

export default defineConfig({
  // DOCS_ALLOWED_HOSTS (comma-separated, set in your own environment, e.g. mise.local.toml) lets the
  // dev server be browsed by another host's name
  vite: { server: { allowedHosts: allowedHosts() } },
  // ...
});
```

If the site also runs behind code-server's port proxy (`SITE_BASE=/absproxy/<port>`), requests arrive
with code-server's host name, so allow every host in that case only:

```js
vite: { server: { allowedHosts: BASE === "/" ? allowedHosts() : true } },
```

Don't use Vite's `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` instead. Its leading underscores mark it as
internal, and it is ignored when `allowedHosts` is `true`.

## 3. The host name in a gitignored mise file

In the repo, add to `.gitignore`:

```
# Per-machine settings, e.g. DOCS_ALLOWED_HOSTS
mise.local.toml
```

On each dev machine, create `mise.local.toml` next to `mise.toml` and trust it (`mise trust mise.local.toml`):

```toml
# This machine only (gitignored)
[env]
DOCS_ALLOWED_HOSTS = "<dev-host>"
```

Start the server from a shell where mise has loaded it (`mise env | grep DOCS` shows it). A server
that is already running keeps its old settings: `npm run docs:stop`, then `npm run docs:dev`.

To check, curl the server with a `Host:` header. An unlisted host gets `403`, and `<dev-host>` gets
the page:

```sh
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: <dev-host>:4321' http://localhost:4321/
```

## 4. A product's own preview server (optional)

Some products have their own preview server as well as the docs site, such as an Express script behind
`npm run preview`. It runs in the foreground, so it has no stop command of its own. Give it one with a
pid file:

- When it starts listening, the server writes `process.pid` to `.cache/preview.pid`. `.cache/` is
  already gitignored. On `exit`, it deletes the file only if the file still holds its own pid. It
  turns `SIGINT`, `SIGTERM` and `SIGHUP` into `process.exit(0)` so that the `exit` handler runs.
- `scripts/preview-stop.js` reads the pid and sends `SIGTERM`. If there is no file, it says
  `No preview running`. If the process has already gone (`ESRCH`), it deletes the old file.
- Add `"preview:stop": "node scripts/preview-stop.js"` to the root `package.json`.
- A second start on a port that is in use fails with a message pointing to `preview:stop`.

**Express 5 gotcha:** `app.listen(port, callback)` also calls `callback` when listening fails, with the
error as its argument. A callback that writes the pid file without checking lets a failed second start
overwrite the running server's pid file and then delete it on exit, so `preview:stop` can't find the
server. Check the error first:

```js
const server = web.listen(port, (err) => {
  if (err?.code === "EADDRINUSE") {
    console.error(`Port ${port} is in use: is a preview already running? Stop it with npm run preview:stop`);
    process.exit(1);
  }
  if (err) throw err;
  fs.mkdirSync(path.dirname(pidFile), { recursive: true });
  fs.writeFileSync(pidFile, String(process.pid));
  console.log(`Preview on http://localhost:${port}/`);
});
```

signalk-datalab-plugin has a working copy of all four steps (`site/astro.config.mjs`, `scripts/preview.js`,
`scripts/preview-stop.js`).
