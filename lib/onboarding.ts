import { useState } from 'react';

export const AGENTS = ['chatgpt', 'claude', 'claude-code', 'codex', 'cursor', 'other'] as const;

export type Agent = (typeof AGENTS)[number];

const KEY = 'agent';

export function useAgent() {
  const [agent, setAgent] = useState<Agent>(() => AGENTS.find((each) => each === localStorage.getItem(KEY)) ?? AGENTS[0]);
  const select = (selected: Agent) => {
    localStorage.setItem(KEY, selected);
    setAgent(selected);
  };
  return [agent, select] as const;
}
