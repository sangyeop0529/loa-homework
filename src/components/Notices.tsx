import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Notice } from '../types'

const LIST = 'https://lostark.game.onstove.com/News/Notice/List'

/** 로스트아크 최신 공지사항. 누르면 공식 홈페이지가 새 창으로 열린다 */
export default function Notices() {
  const [notices, setNotices] = useState<Notice[]>([])
  const [message, setMessage] = useState('불러오는 중…')
  // 화면을 계속 켜 두어도 1시간마다 새로 받는다
  const hour = Math.floor(Date.now() / 3_600_000)

  useEffect(() => {
    let active = true
    api<Notice[]>('GET', 'notices')
      .then((list) => {
        if (!active) return
        setNotices(list)
        setMessage('공지사항이 없어요.')
      })
      .catch(() => active && setMessage('공지사항을 불러오지 못했어요.'))
    return () => {
      active = false
    }
  }, [hour])

  return (
    <>
      <div className="notice-head">
        <h3>로스트아크 공지사항</h3>
        <a href={LIST} target="_blank" rel="noreferrer">
          전체 보기
        </a>
      </div>
      {notices.length > 0 ? (
        <ul className="card plain notices">
          {notices.map((notice) => (
            <li key={notice.link}>
              <a href={notice.link} target="_blank" rel="noreferrer">
                <span>{notice.title}</span>
                <span className="muted">
                  {notice.type} · {notice.date.slice(5, 10).replace('-', '.')}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{message}</p>
      )}
    </>
  )
}
