/** 직접 그린 금화 모양. 옆에 금액이 있으므로 화면 낭독기에는 읽히지 않는다 */
export default function GoldIcon() {
  return (
    <svg className="coin" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="#e3b04b" />
      <circle cx="8" cy="8" r="5" fill="#f3d17e" />
      <path d="M8 4.8 11.2 8 8 11.2 4.8 8Z" fill="#b57f22" />
    </svg>
  )
}
