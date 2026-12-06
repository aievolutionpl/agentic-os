import type { Agent } from "./shared.js";

export interface CatalogModel {
  id: string;
  name: string;
  /** Curated suggestion, shown until (or alongside) a live catalog. */
  suggested?: true;
}

/**
 * Curated, current model suggestions per agent (reviewed 2026-12).
 *
 * These are only suggestions: live catalogs read from the connection
 * (Codex `model/list`, Antigravity `models`, ACP probes, local servers)
 * always take precedence. Every agent also accepts a custom model ID.
 * Claude entries use aliases the Claude Code CLI resolves to the newest
 * model of each family, plus pinned IDs for reproducible runs.
 */
export const SUGGESTED_MODELS: Partial<Record<Agent, readonly CatalogModel[]>> = {
  claude: [
    { id: "opus", name: "Claude Opus · najnowszy (alias)" },
    { id: "sonnet", name: "Claude Sonnet · najnowszy (alias)" },
    { id: "haiku", name: "Claude Haiku · najnowszy (alias)" },
    { id: "claude-fable-5-2", name: "Claude Fable 5.2" },
    { id: "claude-opus-5-5", name: "Claude Opus 5.5" },
    { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5" },
    { id: "claude-haiku-5-5", name: "Claude Haiku 5.5" },
  ],
};

const CLAUDE_ALIAS_EN: Record<string, string> = {
  opus: "Claude Opus · latest (alias)",
  sonnet: "Claude Sonnet · latest (alias)",
  haiku: "Claude Haiku · latest (alias)",
};

/** Suggestions for one agent, labelled for the UI language. */
export function suggestedModels(agent: Agent, language: "pl" | "en" = "pl"): CatalogModel[] {
  return (SUGGESTED_MODELS[agent] ?? []).map((model) => ({
    ...model,
    name: language === "en" && CLAUDE_ALIAS_EN[model.id] && agent === "claude" ? CLAUDE_ALIAS_EN[model.id]! : model.name,
    suggested: true as const,
  }));
}

/**
 * Live models first (deduplicated, live names win), then curated suggestions
 * the live catalog did not already list.
 */
export function mergeModels(live: readonly { id: string; name: string }[], suggested: readonly CatalogModel[]): CatalogModel[] {
  const seen = new Set<string>();
  const out: CatalogModel[] = [];
  for (const model of live) {
    const id = model.id?.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name: model.name?.trim() || id });
  }
  for (const model of suggested) {
    if (seen.has(model.id)) continue;
    seen.add(model.id);
    out.push(model);
  }
  return out;
}
