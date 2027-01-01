/** GET /api/notices → 로스트아크 최신 공지사항 */
import type { Notice } from '../src/types.js'
import { HttpError, json, route } from './_lib/http.js'
import { fetchNotices } from './_lib/lostark.js'

export const config = { regions: ['icn1'] }

const COUNT = 7
const SITE = 'https://lostark.game.onstove.com/'

export const GET = route(async (request) => {
  // 주소 뒤에 아무 값이나 붙여 캐시를 피하고 API 호출 한도를 쓰는 것을 막는다
  if (new URL(request.url).search) throw new HttpError(400, '잘못된 요청이에요.')
  const notices: Notice[] = (await fetchNotices())
    .filter((item) => item.Title && item.Date && item.Link?.startsWith(SITE))
    .sort((a, b) => b.Date.localeCompare(a.Date))
    .slice(0, COUNT)
    .map((item) => ({ title: item.Title, date: item.Date, link: item.Link, type: item.Type ?? '공지' }))
  // 누구에게나 같은 내용이라 10분 동안 모두가 같은 결과를 쓴다
  return json(notices, { 'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600' })
})
