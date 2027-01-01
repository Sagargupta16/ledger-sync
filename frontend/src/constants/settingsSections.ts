import { ROUTES } from '.'

/** Section titles on the Settings page, so a link and its section cannot drift apart. */
export type SettingsSectionTitle =
  | 'Access Tokens'
  | 'Account Classifications'
  | 'AI Assistant'
  | 'Anomalies and Accounts'
  | 'Categorization Rules'
  | 'Dashboard Widgets'
  | 'Display & Preferences'
  | 'Expense Categories'
  | 'Financial Settings'
  | 'Income & Salary Structure'
  | 'Income Classification'
  | 'Investment Account Mappings'
  | 'Notifications'

/** The id a section is reached by in the address, e.g. `account-classifications`. */
export function settingsSectionId(title: SettingsSectionTitle): string {
  return title.toLowerCase().replace(/[^a-z]+/g, '-')
}

/** A Settings link that opens one section and scrolls to it. */
export function settingsLink(title: SettingsSectionTitle): string {
  return `${ROUTES.SETTINGS}#${settingsSectionId(title)}`
}
