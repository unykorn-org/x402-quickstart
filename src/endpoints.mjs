/**
 * Canonical public UnyKorn and Genesis402 endpoints.
 * All endpoints are non-custodial protocol rails.
 */
export const CANONICAL_ENDPOINTS = Object.freeze([
  Object.freeze({
    id: "genesis402-status",
    name: "Genesis402 Status",
    envKey: "GENESIS402_STATUS_URL",
    url: "https://genesis402.com/status.json",
    method: "GET",
    note: "Genesis402 x402 / MPP gateway status"
  }),
  Object.freeze({
    id: "unykorn-mcp",
    name: "UnyKorn Hosted Streamable HTTP MCP",
    envKey: "UNYKORN_MCP_URL",
    url: "https://twin.unykorn.org/mcp",
    method: "GET",
    note: "Hosted Streamable HTTP MCP endpoint"
  }),
  Object.freeze({
    id: "unykorn-chain-gate",
    name: "UnyKorn Record Chain Gate",
    envKey: "UNYKORN_CHAIN_GATE_URL",
    url: "https://chain.unykorn.ai/gate/",
    method: "GET",
    note: "UnyKorn Record Chain JSON-RPC gate (eip155:37332)"
  })
]);

/**
 * Validate that a probe endpoint URL uses HTTPS and has a non-empty hostname.
 * @param {string} rawUrl
 * @returns {URL}
 */
export function validateEndpointUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim().length === 0) {
    throw new TypeError("Endpoint URL must be a non-empty string");
  }
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "https:") {
    throw new RangeError(`Endpoint URL must use https: protocol (received ${parsed.protocol})`);
  }
  if (!parsed.hostname) {
    throw new RangeError("Endpoint URL must include a valid hostname");
  }
  return parsed;
}

/**
 * Resolve endpoints with optional environment variable overrides.
 * @param {Record<string, string | undefined>} [env]
 * @returns {Array<{id: string, name: string, url: string, method: string, note: string}>}
 */
export function resolveEndpoints(env = process.env) {
  return CANONICAL_ENDPOINTS.map((ep) => {
    const override = env?.[ep.envKey];
    const url = typeof override === "string" && override.trim().length > 0 ? override.trim() : ep.url;
    validateEndpointUrl(url);
    return {
      id: ep.id,
      name: ep.name,
      url,
      method: ep.method,
      note: ep.note
    };
  });
}
