import test from "node:test";
import assert from "node:assert/strict";
import {
  CANONICAL_ENDPOINTS,
  GENESIS402_MCP_IMAGE,
  GENESIS402_MCP_NPX_PKG,
  buildMcpConfigs,
  formatMcpConfig,
  resolveEndpoints,
  runDoctor,
  validateEndpointUrl
} from "../src/index.mjs";
import { runCli } from "../bin/cli.mjs";

function createIoBuffer() {
  let out = "";
  let err = "";
  return {
    io: {
      stdout: { write: (s) => { out += s; } },
      stderr: { write: (s) => { err += s; } }
    },
    getOut: () => out,
    getErr: () => err
  };
}

test("canonical endpoints include genesis402, twin MCP, and chain gate over HTTPS", () => {
  assert.equal(CANONICAL_ENDPOINTS.length, 3);
  const urls = CANONICAL_ENDPOINTS.map((ep) => ep.url);
  assert.deepEqual(urls, [
    "https://genesis402.com/status.json",
    "https://twin.unykorn.org/mcp",
    "https://chain.unykorn.ai/gate/"
  ]);
  for (const url of urls) {
    assert.equal(validateEndpointUrl(url).protocol, "https:");
  }
});

test("validateEndpointUrl rejects non-HTTPS and invalid values", () => {
  assert.throws(() => validateEndpointUrl("http://genesis402.com/status.json"), RangeError);
  assert.throws(() => validateEndpointUrl(""), TypeError);
  assert.throws(() => validateEndpointUrl(null), TypeError);
});

test("resolveEndpoints supports safe HTTPS overrides", () => {
  const resolved = resolveEndpoints({
    GENESIS402_STATUS_URL: "https://staging.genesis402.com/status.json"
  });
  assert.equal(resolved[0].url, "https://staging.genesis402.com/status.json");
  assert.equal(resolved[1].url, "https://twin.unykorn.org/mcp");
});

test("runDoctor --offline passes deterministically without network access", async () => {
  const result = await runDoctor({ offline: true });
  assert.equal(result.mode, "offline");
  assert.equal(result.ok, true);
  assert.equal(result.mcpClientsValid, true);
  assert.equal(result.checks.length, 3);
  for (const check of result.checks) {
    assert.equal(check.ok, true);
    assert.equal(check.reachable, null);
    assert.equal(check.status, null);
  }
});

test("runDoctor live mode reports HTTP statuses with injected fetch", async () => {
  const stubFetch = async (url) => {
    if (url.includes("genesis402.com")) {
      return { status: 200 };
    }
    if (url.includes("twin.unykorn.org")) {
      return { status: 405 };
    }
    return { status: 200 };
  };

  const result = await runDoctor({ offline: false, fetchImpl: stubFetch });
  assert.equal(result.mode, "live");
  assert.equal(result.ok, true);
  assert.equal(result.checks[0].status, 200);
  assert.equal(result.checks[1].status, 405);
  assert.equal(result.checks[1].reachable, true);
});

test("runDoctor live mode fails cleanly on network error or 5xx", async () => {
  const failingFetch = async (url) => {
    if (url.includes("chain.unykorn.ai")) {
      throw new Error("ENOTFOUND");
    }
    return { status: 503 };
  };

  const result = await runDoctor({ offline: false, fetchImpl: failingFetch });
  assert.equal(result.ok, false);
  assert.equal(result.checks[0].ok, false);
  assert.equal(result.checks[0].status, 503);
  assert.equal(result.checks[2].reachable, false);
  assert.equal(result.checks[2].detail, "ENOTFOUND");
});

test("buildMcpConfigs generates valid configs for Claude, Cursor, Windsurf, and Docker", () => {
  const configs = buildMcpConfigs();
  assert.ok(configs.claude.mcpServers.genesis402);
  assert.deepEqual(configs.claude.mcpServers.genesis402.args, ["-y", GENESIS402_MCP_NPX_PKG]);
  assert.equal(configs.cursor.mcpServers["unykorn-twin"].url, "https://twin.unykorn.org/mcp");
  assert.equal(configs.windsurf.mcpServers["unykorn-twin"].serverUrl, "https://twin.unykorn.org/mcp");
  assert.equal(configs.docker.command, `docker run -i --rm ${GENESIS402_MCP_IMAGE}`);
  assert.deepEqual(configs.docker.mcpServers.genesis402.args, [
    "run",
    "-i",
    "--rm",
    GENESIS402_MCP_IMAGE
  ]);
});

test("formatMcpConfig returns valid JSON when requested and rejects invalid targets", () => {
  const jsonText = formatMcpConfig("docker", { json: true });
  const parsed = JSON.parse(jsonText);
  assert.equal(parsed.docker.command, `docker run -i --rm ${GENESIS402_MCP_IMAGE}`);
  assert.throws(() => formatMcpConfig("invalid-client"), RangeError);
});

test("CLI executes doctor --offline --json and mcp-config --json cleanly", async () => {
  const doctorBuf = createIoBuffer();
  const code1 = await runCli(["doctor", "--offline", "--json"], doctorBuf.io);
  assert.equal(code1, 0);
  const doctorJson = JSON.parse(doctorBuf.getOut());
  assert.equal(doctorJson.ok, true);
  assert.equal(doctorJson.mode, "offline");

  const mcpBuf = createIoBuffer();
  const code2 = await runCli(["mcp-config", "--target", "claude", "--json"], mcpBuf.io);
  assert.equal(code2, 0);
  const mcpJson = JSON.parse(mcpBuf.getOut());
  assert.ok(mcpJson.claude.mcpServers.genesis402);
});

test("CLI rejects unknown commands and bad timeout values", async () => {
  const badCmd = createIoBuffer();
  assert.equal(await runCli(["unknown"], badCmd.io), 1);
  assert.match(badCmd.getErr(), /Unknown command/);

  const badTimeout = createIoBuffer();
  await assert.rejects(() => runCli(["doctor", "--offline", "--timeout", "abc"], badTimeout.io), RangeError);
});
