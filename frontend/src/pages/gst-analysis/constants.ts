import { colors } from '@/constants/colors'

type AppColor = keyof typeof colors.app

/**
 * Palette key per GST slab. Unknown slabs fall back to blue.
 */
const GST_SLAB_COLOR_KEYS: Record<number, AppColor> = {
  0: 'green',
  3: 'yellow',
  5: 'teal',
  12: 'blue',
  18: 'indigo',
  28: 'orange',
  40: 'red',
}

const slabKey = (slab: number): AppColor => GST_SLAB_COLOR_KEYS[slab] ?? 'blue'

/** CSS var() for DOM styles, which follow a theme toggle on their own. */
export function gstSlabCssColor(slab: number): string {
  return colors.app[slabKey(slab)]
}
