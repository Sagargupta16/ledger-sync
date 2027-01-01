import { useState, useRef, useEffect } from 'react'

import { Tag, Plus } from 'lucide-react'

import { useUpdateTransactionTags } from '@/hooks/api/useTags'
import { useDismissable } from '@/hooks/useDismissable'
import { Button, Input } from '@/components/ui'

const MAX_TAGS = 10
const MAX_TAG_LENGTH = 50
/** Room the popover needs under its trigger (px) before it opens upward. */
const POPOVER_ROOM = 380
/** Gap kept between the popover and its trigger, and from the edge of the screen (px). */
const POPOVER_GAP = 4

/** Viewport-fixed offsets, so the table's scroll container cannot clip the popover. */
interface PopoverAnchor {
  right: number
  maxHeight: number
  top?: number
  bottom?: number
}

function popoverAnchor(trigger: DOMRect): PopoverAnchor {
  const right = document.documentElement.clientWidth - trigger.right
  // On a phone the tab bar floats over the bottom of the page; #main-content
  // reserves its height as scroll padding ("auto" where there is no bar).
  const main = document.getElementById('main-content')
  const dock = main ? Number.parseFloat(getComputedStyle(main).scrollPaddingBottom) || 0 : 0
  const below = window.innerHeight - dock - trigger.bottom
  if (below < POPOVER_ROOM && trigger.top > below) {
    return {
      right,
      bottom: window.innerHeight - trigger.top + POPOVER_GAP,
      maxHeight: trigger.top - POPOVER_GAP * 2,
    }
  }
  return { right, top: trigger.bottom + POPOVER_GAP, maxHeight: below - POPOVER_GAP * 2 }
}

interface TagEditorProps {
  transactionId: string
  tags: string[]
  availableTags: string[]
}

/**
 * Inline popover for editing a transaction's tags: check/uncheck existing
 * tags or add a new one. Apply replaces the full tag list via PUT.
 */
export default function TagEditor({ transactionId, tags, availableTags }: Readonly<TagEditorProps>) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<PopoverAnchor>({ right: 0, top: 0, maxHeight: 0 })
  const [draft, setDraft] = useState<string[]>(tags)
  const [newTag, setNewTag] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  const updateTags = useUpdateTransactionTags()

  // Re-seed the draft each time the popover opens (discard stale edits)
  const handleOpen = () => {
    const trigger = ref.current?.getBoundingClientRect()
    if (!trigger) return
    setAnchor(popoverAnchor(trigger))
    setDraft(tags)
    setNewTag('')
    setOpen(true)
  }

  // Closing by outside click / Escape discards the draft
  useDismissable(open, ref, () => setOpen(false))

  // A fixed popover would drift from its trigger on scroll or resize, so close
  // it; scrolling the tag list inside the popover is left alone.
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e.target instanceof Node && ref.current?.contains(e.target)) return
      setOpen(false)
    }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const toggleTag = (tag: string) => {
    setDraft((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  const handleAddNew = () => {
    const trimmed = newTag.trim()
    if (!trimmed || trimmed.length > MAX_TAG_LENGTH) return
    if (draft.includes(trimmed) || draft.length >= MAX_TAGS) return
    setDraft((prev) => [...prev, trimmed])
    setNewTag('')
  }

  const handleApply = () => {
    updateTags.mutate(
      { transactionId, tags: draft },
      { onSuccess: () => setOpen(false) },
    )
  }

  // All checkable options: known facet tags plus draft-only new ones
  const options = [...new Set([...availableTags, ...draft])]
  const atCap = draft.length >= MAX_TAGS

  return (
    <div ref={ref} className="relative inline-block">
      <Button
        type="button"
        variant="ghost"
        size="md"
        onClick={() => (open ? setOpen(false) : handleOpen())}
        className="p-0 text-muted-foreground"
        title="Edit tags"
        aria-label="Edit tags"
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Tag className="w-4 h-4" aria-hidden="true" />
      </Button>

      {open && (
        <div
          style={anchor}
          className="fixed z-50 flex w-64 flex-col gap-3 rounded-lg border border-border bg-surface-dropdown p-3 shadow-[var(--glass-shadow-strong)]"
        >
          {options.length > 0 ? (
            <ul className="max-h-48 min-h-11 space-y-0.5 overflow-y-auto">
              {options.map((tag) => (
                <li key={tag}>
                  <label className="flex items-center gap-2.5 px-2 py-2 min-h-[44px] rounded-lg hover:bg-[var(--overlay-3)] transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.includes(tag)}
                      onChange={() => toggleTag(tag)}
                      className="w-4 h-4 shrink-0 accent-primary"
                    />
                    <span className="text-sm text-foreground truncate">{tag}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground px-1 py-1">No tags yet</p>
          )}

          {/* Add new tag */}
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <Input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddNew()
                }}
                placeholder="New tag"
                maxLength={MAX_TAG_LENGTH}
                disabled={atCap}
                aria-label="New tag name"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={handleAddNew}
              disabled={!newTag.trim() || atCap}
              className="shrink-0 bg-primary/15 p-0 text-primary hover:bg-primary/25 hover:text-primary"
              aria-label="Add tag"
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
          {atCap && (
            <p className="text-xs text-muted-foreground">Maximum of {MAX_TAGS} tags per transaction</p>
          )}

          {/* Apply / Cancel */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setOpen(false)}
              className="px-3 text-muted-foreground"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={handleApply}
              disabled={updateTags.isPending}
              className="bg-primary/15 px-4 text-primary hover:bg-primary/25 hover:text-primary"
            >
              {updateTags.isPending ? 'Saving...' : 'Apply'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
