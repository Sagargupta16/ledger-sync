import { useMemo } from 'react'

import { useVestFx } from '@/hooks/api/useRsuTax'
import { withVestTaxValues } from '@/lib/rsuTaxFx'
import { selectRsuGrants, usePreferencesStore } from '@/store/preferencesStore'

/** The user's grants valued for tax, with the read behind it for the page's status. */
export function useTaxedRsuGrants() {
  const grants = usePreferencesStore(selectRsuGrants)
  const vestFxQuery = useVestFx(grants.length > 0)
  const records = vestFxQuery.data
  const rsuGrants = useMemo(() => withVestTaxValues(grants, records), [grants, records])
  return { rsuGrants, vestFxQuery }
}
