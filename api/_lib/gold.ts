import { db, eq } from './db.js'

/** 골드 캐릭터로 지정한 수. except는 세지 않는다 */
export async function countGold(memberId: string, except?: string) {
  const rows = await db.select<{ id: string }>('characters', {
    select: 'id',
    member_id: eq(memberId),
    bound_gold: eq('false'),
  })
  return rows.filter((row) => row.id !== except).length
}
