# Changelog

## [Unreleased]

- `kill_on_timeout` option: when `timeout_seconds` runs out, stop the command and close its pane
  instead of leaving it running.

## [0.2.0]

- Releases publish automatically: merging a version bump to `main` tests it, publishes it to npm
  and creates the tag and GitHub release.
- The README links cc-rex under "Related".
- `ready` option: give a regex for a dev server's startup line and `rex_run` returns as soon as it
  appears, with the server still running in its pane.

## [0.1.2]

- Releases are published to npm from GitHub Actions with trusted publishing, with provenance; the README says how to release.

## [0.1.1]

- README: a Related section linking pi-mermaid and java-dev-rex-plugins, and how to run the tests.
- Tests (`rex_run`, `/rex-close`) with a fake pi, type checking and CI; no change to the extension itself.

## [0.1.0]

- `rex_run` tool: run a command in a Rex pane below pi, wait, return exit code and output tail; a one-line status (elapsed time, latest line) while it runs.
- Prompt guidelines telling the model it runs inside Rex, when to prefer `rex_run` over `bash`, and to pass plain unfiltered commands so the user sees the full output.
- `/rex-close` command to close panes opened by `rex_run`.
- Does nothing outside Rex (`$REX_BLOCK` unset).
