/** 'FY 2024-25' as '24-25' for a crowded phone axis; other labels only lose the FY prefix. */
export function shortFyLabel(fy: string): string {
  const label = fy.replace(/^FY\s*/i, '')
  const span = /^\d{2}(\d{2})-(\d{2})$/.exec(label)
  return span ? `${span[1]}-${span[2]}` : label
}
