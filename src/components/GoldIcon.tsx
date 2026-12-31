// 직접 그린 아이콘. 옆에 금액이 있으므로 화면 낭독기에는 읽히지 않는다

/** 금화: 레이드별 골드 */
export function GoldIcon() {
  return (
    <svg className="coin" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="#e3b04b" />
      <circle cx="8" cy="8" r="5" fill="#f3d17e" />
      <path d="M8 4.8 11.2 8 8 11.2 4.8 8Z" fill="#b57f22" />
    </svg>
  )
}

/** 쌓아 둔 금괴: 이번 주 골드 합계 */
export function GoldBarsIcon() {
  return (
    <svg className="bars" viewBox="0 0 28 20" width="28" height="20" aria-hidden="true">
      <GoldBar x={7.5} y={1} />
      <GoldBar x={1} y={10.5} />
      <GoldBar x={14} y={10.5} />
    </svg>
  )
}

function GoldBar({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M3 0h7l1 2.5H2Z" fill="#fbe3a1" />
      <path d="M2 2.5h9l2 6H0Z" fill="#e3b04b" />
      <path d="M3.6 4.4h5.8l.6 1.9H3Z" fill="#c08a2b" />
    </g>
  )
}
