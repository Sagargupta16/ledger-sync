import { CheckCircle, Key, Zap } from 'lucide-react'

import type { AIMode } from '@/services/api/aiConfig'
import type { UsageResponse } from '@/services/api/aiUsage'

import { FieldHint } from '@/pages/settings/sectionPrimitives'

interface ModeToggleProps {
  mode: AIMode
  onChange: (mode: AIMode) => void
  appLimit: number
  pending: boolean
}

function usageTone(ratio: number): string {
  if (ratio >= 1) return 'text-app-red'
  if (ratio >= 0.8) return 'text-app-yellow'
  return 'text-muted-foreground'
}

export function ModeToggle({ mode, onChange, appLimit, pending }: Readonly<ModeToggleProps>) {
  return (
    <fieldset className="space-y-2 border-0 p-0 m-0">
      {/* Native <fieldset>/<legend> is the semantic grouping element for a set
          of choice cards (no role="group" needed). */}
      <legend className="block text-sm font-medium text-foreground mb-1.5 p-0">
        How to power the chat
      </legend>
      <div className="grid grid-cols-1 gap-2">
        <ModeCard
          id="ai-mode-app-bedrock"
          selected={mode === 'app_bedrock'}
          disabled={pending}
          onClick={() => onChange('app_bedrock')}
          icon={<Zap className="w-4 h-4" />}
          title="Use the app's shared key (free, limited)"
          subtitle={appLimit > 0
            ? `Up to ${appLimit} AI calls per day. No setup. Model picked by the app.`
            : 'No setup. Model picked by the app. Service rate limits apply.'}
        />
        <ModeCard
          id="ai-mode-byok"
          selected={mode === 'byok'}
          disabled={pending}
          onClick={() => onChange('byok')}
          icon={<Key className="w-4 h-4" />}
          title="Bring your own key (BYOK)"
          subtitle="Use your own OpenAI, Anthropic, or Bedrock key. Your provider charges and service limits apply."
        />
      </div>
    </fieldset>
  )
}

interface ModeCardProps {
  id: string
  selected: boolean
  disabled: boolean
  onClick: () => void
  icon: React.ReactNode
  title: string
  subtitle: string
}

function ModeCard(props: Readonly<ModeCardProps>) {
  const { id, selected, disabled, onClick, icon, title, subtitle } = props
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`min-h-11 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
        selected
          ? 'border-primary bg-primary/5'
          : 'border-border bg-[var(--overlay-1)] hover:border-[var(--hairline-5)] hover:bg-[var(--overlay-2)]'
      } disabled:opacity-50 disabled:cursor-wait`}
    >
      <div className="flex items-center gap-2">
        <span className={selected ? 'text-primary' : 'text-muted-foreground'}>{icon}</span>
        <span className="text-sm font-medium text-foreground">{title}</span>
        {selected && <CheckCircle className="w-3.5 h-3.5 text-primary ml-auto" />}
      </div>
      <p className="text-xs text-muted-foreground mt-1 ml-6">{subtitle}</p>
    </button>
  )
}

function AppMessageBadge({
  usage,
}: Readonly<{ usage: UsageResponse | undefined }>) {
  if (!usage) return null
  const used = usage.messages_today
  const cap = usage.limits.app_daily_messages
  if (cap <= 0) {
    return <span className="text-xs text-muted-foreground">No daily app quota</span>
  }
  const remaining = Math.max(cap - used, 0)
  const ratio = used / cap
  const tone = usageTone(ratio)
  return (
    <span className={`text-xs tabular-nums ${tone}`}>
      {remaining} / {cap} calls left
    </span>
  )
}

export function AppModePanel({
  usage,
}: Readonly<{ usage: UsageResponse | undefined }>) {
  return (
    <div className="space-y-2 border-t border-border pt-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">Today's usage</span>
        <AppMessageBadge usage={usage} />
      </div>
      {usage?.app_access === false && (
        <FieldHint>
          The app's shared AI is for invited accounts. Save your own key with a personal
          provider to use the assistant.
        </FieldHint>
      )}
      <FieldHint>
        App mode uses the shared Bedrock key and the app's model. Tool-assisted messages can
        use more than one AI call. The daily quota resets at midnight UTC. A personal key
        uses your provider account and its billing.
      </FieldHint>
    </div>
  )
}
