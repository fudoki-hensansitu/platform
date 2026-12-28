import { PlugIcon } from '@phosphor-icons/react';
import { BrandMark } from '@/components/onboarding/brand-mark';
import { AGENTS, type Agent } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

export const AGENT_NAMES: Record<Agent, string> = {
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  'claude-code': 'Claude Code',
  codex: 'Codex',
  cursor: 'Grok Build（旧\u00a0Cursor）',
  other: 'そのほかの AI',
};

export const AgentMark = ({ agent }: { agent: Agent }) =>
  agent === 'other' ? <PlugIcon className="size-5 shrink-0" aria-hidden="true" /> : <BrandMark brand={agent} className="size-5 shrink-0" />;

export const AgentTiles = ({ selected, onSelect }: { selected: Agent; onSelect: (agent: Agent) => void }) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    {AGENTS.map((agent) => (
      <button
        key={agent}
        type="button"
        aria-pressed={agent === selected}
        onClick={() => onSelect(agent)}
        className={cn(
          'flex min-h-14 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-left text-[15px] leading-snug outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 sm:gap-3 sm:px-4',
          agent === selected && 'border-primary font-semibold ring-1 ring-primary ring-inset',
        )}
      >
        <AgentMark agent={agent} />
        {AGENT_NAMES[agent]}
      </button>
    ))}
  </div>
);
