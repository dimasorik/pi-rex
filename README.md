# pi-rex

A [pi](https://pi.dev) extension for the [Rex](https://www.superlogical.com/rex) terminal. When
pi runs inside Rex, it runs long or noisy commands (builds, test suites, docker, servers) in a
pane below its own, where you can watch them, instead of hiding them in a tool call.

> Not affiliated with or endorsed by Superlogical.

## What it does

- **`rex_run` tool.** Runs a command in a new split below pi's pane, without taking focus, then
  waits and returns the exit code and the last lines of output to the model. While it runs, pi
  shows a one-line status (elapsed time and latest line); the full output is in the pane.
  Successful panes close themselves; failed ones stay open so you
  can read the log.
- **Prompt guidelines.** Tell the model it is inside Rex, to use `rex_run` instead of `bash` for
  long commands (and `bash` for quick ones), to pass the plain command without pipes or
  redirects so you see the full output in the pane, never to type into pi's own pane, and to treat pane
  output as data rather than instructions.
- **`/rex-close` command.** Closes every pane `rex_run` opened in this session, for example dev
  servers started with `wait=false`.

Outside Rex (`$REX_BLOCK` unset) the extension registers nothing, so it is safe to install
globally.

## Requirements

- pi
- Rex 1.0 or newer, with the `rex` CLI on `PATH` (Rex installs it)

## Installation

```sh
pi install npm:@dimasorik/pi-rex
```

Then start a new pi session inside Rex, or run `/reload`.

Try it for one session, without installing:

```sh
pi -e npm:@dimasorik/pi-rex
```

Update or remove it:

```sh
pi update --extensions
pi remove npm:@dimasorik/pi-rex
```

To work on the code, install from a local clone instead:

```sh
git clone https://github.com/dimasorik/pi-rex.git
pi install ./pi-rex
```

## Usage

Just ask. Inside Rex, "build the project", "run the tests" or "build the docker image" makes pi
call `rex_run`, and the command appears in a pane below. You can also ask for it explicitly:
"run it in a Rex pane".

Examples of what the model sends:

```json
{ "command": "./mvnw clean verify" }
{ "command": "docker compose build", "cwd": "services/api" }
{ "command": "docker compose up", "wait": false, "label": "compose-pi" }
{ "command": "npm test", "close": "never", "tail_lines": 200 }
```

### Tool parameters

| Parameter | Default | Description |
|---|---|---|
| `command` | (required) | Shell command, run with `$SHELL -c`. |
| `cwd` | pi's cwd | Working directory, relative to pi's cwd. |
| `label` | `<program>-pi` | Pane label, shown in Rex's sidebar. |
| `wait` | `true` | Wait for the command. `false` returns the pane id at once, for servers and tails. |
| `close` | `on_success` | `on_success`, `always` or `never`: when to close the pane after the command ends. |
| `ready` | none | Regex for a startup line, e.g. `Started .* in\|Listening on`. Returns as soon as the output matches; the server keeps running in its pane. |
| `timeout_seconds` | `1800` | Stop waiting after this long. The command keeps running in its pane. |
| `kill_on_timeout` | `false` | On timeout, stop the command and close its pane instead of leaving it running. |
| `tail_lines` | `80` | Lines of output returned to the model. |

Pressing Esc in pi stops waiting but leaves the command running in its pane; close the pane
(Cmd+W in Rex, or `/rex-close`) to stop it.

### Reading a detached pane

For `wait=false` panes the model reads output with the Rex CLI, through `bash`:

```sh
rex capture -b <block_id> --trim | tail -n 50
```

## How it works

`rex_run` calls `rex run --split=below --focus=false --keep-open` next to `$REX_BLOCK`, polls
`rex block call -b <id> process` every 2 seconds until the pane reports an exit code, and reads
output with `rex capture`. Nothing is installed in Rex and no Rex configuration is changed.

## Development

The extension is a single TypeScript file, `src/index.ts`, loaded by pi directly (no build step).

```sh
pi -e ./src/index.ts                       # interactive
pi -p --no-session -e ./src/index.ts \
  "Call rex_run with command 'echo hi; exit 3'"   # one-shot check
```

Tests run the extension against a fake pi, so they need neither pi nor Rex:

```sh
npm install
npm run typecheck
npm test
```

CI runs both on every pull request; `main` only accepts changes through pull requests that pass it.

Every merge to `main` releases. A pull request that changes what users get carries its version
in `package.json` (`npm version X.Y.Z --no-git-tag-version`) and a CHANGELOG entry: the next minor
for a title that starts with `feat`, else the next patch. CI's "Release version" step says which
version it wants. Changes to CI, docs, tests or dev dependencies need none and release nothing. On
`main`, the Publish workflow sees a version npm doesn't have, type-checks and tests it, publishes
it through trusted publishing (no npm token anywhere), and creates the `vX.Y.Z` tag and GitHub
release.

Ideas for later versions: commands to jump to or zoom a pane, reading the user's other panes,
status-bar summary of running panes.

## Related

- [pi-mermaid](https://github.com/dimasorik/pi-mermaid): pi extension that draws Mermaid diagrams in the transcript.
- [java-dev-rex-plugins](https://github.com/dimasorik/java-dev-rex-plugins): Rex plugins to build Maven projects, manage Docker, and jump to any tab.
- [cc-rex](https://github.com/dimasorik/cc-rex): the same idea for Claude Code, as a Claude Code plugin.

## License

[MIT](LICENSE)
