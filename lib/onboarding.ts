import { useState } from 'react';

export const AGENTS = ['chatgpt', 'claude', 'claude-code', 'codex', 'cursor', 'other'] as const;

export type Agent = (typeof AGENTS)[number];

const KEY = 'agent';

const saved = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

const save = (agent: Agent) => {
  try {
    localStorage.setItem(KEY, agent);
  } catch {}
};

export function useAgent() {
  const [agent, setAgent] = useState<Agent>(() => {
    const id = saved();
    return AGENTS.find((each) => each === id) ?? AGENTS[0];
  });
  const select = (selected: Agent) => {
    save(selected);
    setAgent(selected);
  };
  return [agent, select] as const;
}
