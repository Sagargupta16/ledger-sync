import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/** Knows the app's own spacing and type tokens, so `p-4` still beats `p-panel`. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: { spacing: ['tile', 'panel'] },
    classGroups: { 'font-size': ['text-panel-title'] },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
