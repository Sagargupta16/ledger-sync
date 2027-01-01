/**
 * Pins the Settings page's account-type vocabulary to the wire vocabulary.
 *
 * `ACCOUNT_TYPES` used to be a hand-copied `string[]` of the same six labels that
 * `ACCOUNT_TYPE_VALUES` already declares. Two copies of one vocabulary drift on
 * the next member: the dropdown keeps offering the old set while the API accepts
 * a new one, and nothing fails. These tests make the identity structural instead
 * of coincidental, so re-forking the list breaks the suite rather than the app.
 */

import { describe, expect, it } from 'vitest'

import { ACCOUNT_TYPE_VALUES } from '@/services/api/accountClassifications'
import { ACCOUNT_TYPES } from '../types'

describe('settings account-type vocabulary', () => {
  it('is the wire vocabulary, not a copy of it', () => {
    // Reference equality, not deep equality: a re-forked literal with identical
    // contents would pass `toEqual` and reintroduce exactly the drift risk.
    expect(ACCOUNT_TYPES).toBe(ACCOUNT_TYPE_VALUES)
  })

  it('is non-empty, so the dropdown can never render zero options', () => {
    expect(ACCOUNT_TYPES.length).toBeGreaterThan(0)
  })
})
