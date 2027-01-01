import { useLocation } from 'react-router'

import { navigationSections } from './Sidebar/navConfig'

/** The other pages of the group this page belongs to; empty for a page with no siblings. */
export function useSiblingPages() {
  const { pathname } = useLocation()
  const section = navigationSections.find(({ items }) => items.some((item) => item.path === pathname))
  return section && section.items.length > 1 ? section : null
}
