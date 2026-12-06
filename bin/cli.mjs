#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { runDoctor } from "../src/doctor.mjs";
import { formatMcpConfig } from "../src/mcp-config.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8"));

function printHelp() {
  process.stdout.write(
    [
      "x402-quickstart v" + pkg.version,
      "Non-custodial Genesis402 x402/L402 endpoint probe and MCP configuration CLI.",
      "",
      "Usage:",
      "  x402-quickstart doctor [--offline] [--json] [--timeout <ms>]",
      "  x402-quickstart mcp-config [--target <claude|cursor|windsurf|docker|all>] [--json]",
      "  x402-quickstart --help | --version",
      ""
    ].join("\n")
  );
}

function parseIntFlag(raw, flagName) {
  if (!/^\d+$/.test(String(raw))) {
    throw new RangeError(`${flagName} must be a positive integer`);
  }
  const value = parseInt(raw, 10);
  if (value <= 0) {
    throw new RangeError(`${flagName} must be greater than zero`);
  }
  return value;
}

export async function runCli(argv, io = { stdout: process.stdout, stderr: process.stderr }) {
  const args = [...argv];
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    if (args.length === 0) {
      printHelp();
      return 0;
    }
    printHelp();
    return 0;
  }

  if (args.includes("--version") || args.includes("-v")) {
    io.stdout.write(`${pkg.version}\n`);
    return 0;
  }

  const command = args.shift();

  if (command === "doctor") {
    let offline = false;
    let json = false;
    let timeoutMs = 5000;

    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (arg === "--offline") {
        offline = true;
      } else if (arg === "--json") {
        json = true;
      } else if (arg === "--timeout") {
        const next = args[i + 1];
        if (next === undefined) {
          io.stderr.write("Missing value for --timeout\n");
          return 1;
        }
        timeoutMs = parseIntFlag(next, "--timeout");
        i += 1;
      } else {
        io.stderr.write(`Unknown option for doctor: ${arg}\n`);
        return 1;
      }
    }

    const result = await runDoctor({ offline, timeoutMs });
    if (json) {
      io.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      io.stdout.write(`x402-quickstart doctor (${result.mode} mode)\n`);
      for (const check of result.checks) {
        const statusText = check.status === null ? "OFFLINE_OK" : `HTTP ${check.status}`;
        const latencyText = check.latencyMs === null ? "-" : `${check.latencyMs}ms`;
        io.stdout.write(`- [${check.ok ? "PASS" : "FAIL"}] ${check.name} (${check.url}) -> ${statusText} (${latencyText})\n`);
      }
      io.stdout.write(`MCP Client Configs: ${result.mcpClientsValid ? "PASS" : "FAIL"}\n`);
    }
    return result.ok ? 0 : 1;
  }

  if (command === "mcp-config") {
    let target = "all";
    let json = false;

    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (arg === "--json") {
        json = true;
      } else if (arg === "--target") {
        const next = args[i + 1];
        if (next === undefined) {
          io.stderr.write("Missing value for --target\n");
          return 1;
        }
        target = next;
        i += 1;
      } else {
        io.stderr.write(`Unknown option for mcp-config: ${arg}\n`);
        return 1;
      }
    }

    const formatted = formatMcpConfig(target, { json });
    io.stdout.write(`${formatted}\n`);
    return 0;
  }

  io.stderr.write(`Unknown command: ${command}\n`);
  return 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runCli(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((err) => {
      process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
      process.exitCode = 1;
    });
}
