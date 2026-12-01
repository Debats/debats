'use server'

import { getAdminContributor } from './admin-guard'

/** Whether who is signed in administers the site: the header then shows her the way in */
export async function mayAdministerAction(): Promise<boolean> {
  return (await getAdminContributor()) !== null
}
