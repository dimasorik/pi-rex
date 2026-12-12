# Changelog

## [0.1.0]

- `rex_run` tool: run a command in a Rex pane below pi, wait, return exit code and output tail; a one-line status (elapsed time, latest line) while it runs.
- Prompt guidelines telling the model it runs inside Rex, when to prefer `rex_run` over `bash`, and to pass plain unfiltered commands so the user sees the full output.
- `/rex-close` command to close panes opened by `rex_run`.
- Does nothing outside Rex (`$REX_BLOCK` unset).
