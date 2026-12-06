import { resolveEndpoints, validateEndpointUrl } from "./endpoints.mjs";
import { buildMcpConfigs, MCP_CLIENTS } from "./mcp-config.mjs";

const DEFAULT_TIMEOUT_MS = 5000;

/**
 * Probe all canonical endpoints or run deterministic offline validation.
 * @param {object} [options]
 * @param {boolean} [options.offline]
 * @param {number} [options.timeoutMs]
 * @param {typeof globalThis.fetch} [options.fetchImpl]
 * @param {Record<string, string | undefined>} [options.env]
 * @returns {Promise<{mode: "offline" | "live", ok: boolean, checks: Array<object>, mcpClientsValid: boolean}>}
 */
export async function runDoctor(options = {}) {
  const {
    offline = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = globalThis.fetch,
    env = process.env
  } = options;

  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError("timeoutMs must be a positive integer");
  }

  const endpoints = resolveEndpoints(env);
  const mcpConfigs = buildMcpConfigs({
    mcpUrl: endpoints.find((ep) => ep.id === "unykorn-mcp")?.url
  });
  const mcpClientsValid = MCP_CLIENTS.every((client) => Boolean(mcpConfigs[client]));

  if (offline) {
    const checks = endpoints.map((ep) => {
      const parsed = validateEndpointUrl(ep.url);
      return {
        id: ep.id,
        name: ep.name,
        url: parsed.toString(),
        reachable: null,
        status: null,
        latencyMs: null,
        ok: true,
        mode: "offline",
        detail: "Deterministic URL and configuration check passed"
      };
    });

    return {
      mode: "offline",
      ok: mcpClientsValid && checks.every((c) => c.ok),
      mcpClientsValid,
      checks
    };
  }

  if (typeof fetchImpl !== "function") {
    throw new TypeError("fetchImpl must be a function in live mode");
  }

  const checks = [];
  for (const ep of endpoints) {
    const start = performance.now();
    try {
      const response = await fetchImpl(ep.url, {
        method: ep.method,
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "user-agent": "x402-quickstart/1.0.0",
          accept: "application/json, text/plain;q=0.9, */*;q=0.8"
        }
      });
      const latencyMs = Math.round(performance.now() - start);
      const ok = response.status >= 200 && response.status < 500;
      checks.push({
        id: ep.id,
        name: ep.name,
        url: ep.url,
        reachable: true,
        status: response.status,
        latencyMs,
        ok,
        mode: "live",
        detail: `HTTP ${response.status}`
      });
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start);
      checks.push({
        id: ep.id,
        name: ep.name,
        url: ep.url,
        reachable: false,
        status: null,
        latencyMs,
        ok: false,
        mode: "live",
        detail: err instanceof Error ? err.message : String(err)
      });
    }
  }

  return {
    mode: "live",
    ok: mcpClientsValid && checks.every((c) => c.ok),
    mcpClientsValid,
    checks
  };
}
