# x402-quickstart

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/unykorn-org/x402-quickstart)
[![CI](https://github.com/unykorn-org/x402-quickstart/actions/workflows/ci.yml/badge.svg)](https://github.com/unykorn-org/x402-quickstart/actions/workflows/ci.yml)
[![Security Scan](https://github.com/unykorn-org/x402-quickstart/actions/workflows/security-scan.yml/badge.svg)](https://github.com/unykorn-org/x402-quickstart/actions/workflows/security-scan.yml)
[![License: all rights reserved](https://img.shields.io/badge/License-all%20rights%20reserved-blue.svg)](LICENSE)

Zero-dependency Node.js 22 ESM CLI and Codespaces quickstart for probing UnyKorn and Genesis402 x402/L402 endpoints and generating copy-paste MCP client configurations.

> **Rails, Not Vaults.** This package provides read-only endpoint diagnostics and non-custodial client configuration. It holds zero private keys and executes zero custodial actions.

## 1-Click Quickstart

Run directly with Node.js 22+ via `npx`:

```bash
npx github:unykorn-org/x402-quickstart doctor
npx github:unykorn-org/x402-quickstart mcp-config
```

Or launch an isolated Node.js 22 environment in GitHub Codespaces using the badge above.

## Commands

### `doctor`

Probes the canonical Genesis402 and UnyKorn endpoints:

- `https://genesis402.com/status.json`
- `https://twin.unykorn.org/mcp`
- `https://chain.unykorn.ai/gate/`

Options:

- `--offline`: Deterministic URL and MCP config validation for offline CI environments
- `--json`: Emit machine-readable JSON output
- `--timeout <ms>`: Positive integer probe timeout in milliseconds (default: `5000`)

```bash
npx github:unykorn-org/x402-quickstart doctor --offline --json
```

### `mcp-config`

Prints copy-paste MCP JSON configuration for Claude Desktop, Cursor, Windsurf, and the signed GHCR container (`docker run -i --rm ghcr.io/fthtrading/genesis402-mcp:0.4.0`).

Options:

- `--target <claude|cursor|windsurf|docker|all>`: Target client (default: `all`)
- `--json`: Emit raw JSON

```bash
npx github:unykorn-org/x402-quickstart mcp-config --target claude --json
npx github:unykorn-org/x402-quickstart mcp-config --target docker
```

## Programmatic Usage (ESM)

```js
import { runDoctor, buildMcpConfigs } from "x402-quickstart";

const report = await runDoctor({ offline: true });
const configs = buildMcpConfigs();
```

## Development & Verification

```bash
node --test
node bin/cli.mjs doctor --offline --json
```

## Security & Governance

- Zero runtime dependencies
- Non-custodial read-only probes
- See [SECURITY.md](SECURITY.md) for coordinated vulnerability reporting
