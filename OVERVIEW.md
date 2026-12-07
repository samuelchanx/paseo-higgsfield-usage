Displays your remaining Higgsfield AI credit balance, subscription plan, and account email on Paseo's Usage screen.

## How it works

The plugin registers a global usage source in the Paseo daemon. When Paseo refreshes usage, the daemon checks for Higgsfield CLI credentials on disk and runs `higgsfield account status --json` to read your current balance and plan. Paseo caches the result using its standard five-minute usage cache.

## Setup

Install the Higgsfield CLI (`@higgsfield/cli`), sign in with `higgsfield auth login`, and select a billing workspace with `higgsfield workspace set <workspace_id>`.

Requires Paseo 0.19.3 or later and works on macOS, Linux, and Windows wherever the `higgsfield` CLI is available on `PATH` or in `~/.local/bin/higgsfield` (or set `HIGGSFIELD_BIN` to the executable path).

## Data and permissions

The plugin runs only on the daemon host and has no client UI bundle. It reads `~/.config/higgsfield/credentials.json` only to detect whether a login exists and invokes the `higgsfield` CLI to query account status from Higgsfield's API. Credentials are never stored in plugin inputs or returned in usage reports.

See the [repository README](https://github.com/samuelchanx/paseo-higgsfield-usage#readme) for installation details.
