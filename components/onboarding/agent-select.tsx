import { Select } from '@base-ui/react/select';
import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react';
import { AGENT_NAMES, AgentMark } from '@/components/onboarding/agent-tiles';
import { AGENTS, type Agent } from '@/lib/onboarding';

export const AgentSelect = ({ selected, onSelect }: { selected: Agent; onSelect: (agent: Agent) => void }) => (
  <Select.Root value={selected} onValueChange={(agent) => agent && onSelect(agent)}>
    <Select.Trigger
      aria-label="使う AI"
      className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-input bg-background px-4 text-left text-[15px] font-semibold outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <AgentMark agent={selected} />
      <Select.Value className="flex-1">{(agent: Agent) => AGENT_NAMES[agent]}</Select.Value>
      <CaretDownIcon className="size-5 shrink-0" aria-hidden="true" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner sideOffset={4} alignItemWithTrigger={false} className="z-50 outline-none">
        <Select.Popup className="max-h-(--available-height) w-(--anchor-width) overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-none">
          {AGENTS.map((agent) => (
            <Select.Item
              key={agent}
              value={agent}
              className="flex min-h-11 cursor-default items-center gap-3 rounded-md px-3 text-[15px] outline-none data-highlighted:bg-accent data-selected:bg-accent"
            >
              <AgentMark agent={agent} />
              <Select.ItemText className="flex-1">{AGENT_NAMES[agent]}</Select.ItemText>
              <Select.ItemIndicator>
                <CheckIcon className="size-5" aria-hidden="true" />
              </Select.ItemIndicator>
            </Select.Item>
          ))}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
);
