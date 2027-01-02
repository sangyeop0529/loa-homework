import { db, eq } from './db.js'

/** 같은 계정(본계정 또는 부계정)에서 골드 캐릭터로 지정한 수. except는 세지 않는다 */
export async function countGold(memberId: string, alt = false, except?: string) {
  const rows = await db.select<{ id: string; alt_account?: boolean }>('characters', {
    select: '*', // 008 SQL을 실행하기 전에는 alt_account가 없다
    member_id: eq(memberId),
    bound_gold: eq('false'),
  })
  return rows.filter((row) => row.id !== except && (row.alt_account ?? false) === alt).length
}
