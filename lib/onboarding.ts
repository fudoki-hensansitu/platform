export const AGENTS = ['chatgpt', 'claude', 'claude-code', 'codex', 'cursor', 'other'] as const;

export type Agent = (typeof AGENTS)[number];
