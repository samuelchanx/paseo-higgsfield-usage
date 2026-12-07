# paseo-higgsfield-usage

Paseo plugin that displays your remaining Higgsfield AI credit balance, subscription plan, and account email on Paseo's Usage screen.

## Prerequisites

1. Install the [Higgsfield CLI](https://www.npmjs.com/package/@higgsfield/cli):
   ```bash
   npm i -g @higgsfield/cli
   ```
2. Sign in and select your billing workspace:
   ```bash
   higgsfield auth login
   higgsfield workspace set <workspace_id>
   ```

## Install in Paseo

```bash
paseo plugin add git:samuelchanx/paseo-higgsfield-usage
```

Once published to the Paseo registry:

```bash
paseo plugin add samuelchanx/higgsfield-usage
```

## Configuration

The plugin looks for `higgsfield` on `PATH`, in `~/.local/bin/higgsfield`, `/opt/homebrew/bin/higgsfield`, or `/usr/local/bin/higgsfield`. You can override the binary path by setting `HIGGSFIELD_BIN` in the Paseo daemon environment.

## Development

```bash
npm install
npm run typecheck
npm test
```

## License

MIT
