export const GENESIS402_MCP_IMAGE = "ghcr.io/fthtrading/genesis402-mcp:0.4.0";
export const GENESIS402_MCP_NPX_PKG = "genesis402-mcp@0.4.0";
export const DEFAULT_HOSTED_MCP_URL = "https://twin.unykorn.org/mcp";
export const MCP_CLIENTS = Object.freeze(["claude", "cursor", "windsurf", "docker"]);

/**
 * Build copy-paste MCP configuration objects for supported clients.
 * Strictly non-custodial client-side config without embedded secrets.
 * @param {object} [options]
 * @param {string} [options.mcpUrl]
 * @returns {Record<string, object>}
 */
export function buildMcpConfigs(options = {}) {
  const mcpUrl = options.mcpUrl ?? DEFAULT_HOSTED_MCP_URL;

  const npxEntry = {
    command: "npx",
    args: ["-y", GENESIS402_MCP_NPX_PKG]
  };

  const dockerEntry = {
    command: "docker",
    args: ["run", "-i", "--rm", GENESIS402_MCP_IMAGE]
  };

  return {
    claude: {
      mcpServers: {
        genesis402: npxEntry,
        "genesis402-docker": dockerEntry
      }
    },
    cursor: {
      mcpServers: {
        genesis402: npxEntry,
        "unykorn-twin": {
          url: mcpUrl
        }
      }
    },
    windsurf: {
      mcpServers: {
        genesis402: npxEntry,
        "unykorn-twin": {
          serverUrl: mcpUrl
        }
      }
    },
    docker: {
      command: `docker run -i --rm ${GENESIS402_MCP_IMAGE}`,
      mcpServers: {
        genesis402: dockerEntry
      }
    }
  };
}

/**
 * Format MCP configuration for a specific client or all clients.
 * @param {string} [target]
 * @param {{ json?: boolean, mcpUrl?: string }} [options]
 * @returns {string}
 */
export function formatMcpConfig(target = "all", options = {}) {
  const { json = false, mcpUrl = DEFAULT_HOSTED_MCP_URL } = options;
  const configs = buildMcpConfigs({ mcpUrl });

  if (target !== "all" && !MCP_CLIENTS.includes(target)) {
    throw new RangeError(
      `Unsupported target "${target}". Expected one of: all, ${MCP_CLIENTS.join(", ")}`
    );
  }

  const selected = target === "all" ? configs : { [target]: configs[target] };

  if (json) {
    return JSON.stringify(selected, null, 2);
  }

  const sections = Object.entries(selected).map(([name, cfg]) => {
    const labelMap = {
      claude: "Claude Desktop (claude_desktop_config.json)",
      cursor: "Cursor (.cursor/mcp.json)",
      windsurf: "Windsurf (~/.codeium/windsurf/mcp_config.json)",
      docker: `Docker Stdio (${GENESIS402_MCP_IMAGE})`
    };
    return `=== ${labelMap[name] ?? name} ===\n${JSON.stringify(cfg, null, 2)}`;
  });

  return sections.join("\n\n");
}
