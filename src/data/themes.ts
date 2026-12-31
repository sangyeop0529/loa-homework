/**
 * 방 꾸미기. rooms.theme에 아래 id를 넣으면 적용된다.
 * 모코코 그림: 응애모코코콘 by 코코넛콘 (@coconut_corn_)
 */
export const THEMES: Record<string, { color: string; image: string } | undefined> = {
  friends: { color: '#9ddb6f', image: '/rooms/friends.png' },
  stream: { color: '#5fe0b4', image: '/rooms/stream.jpg' },
  guild: { color: '#7fb4ff', image: '/rooms/guild.png' },
  // 새 방에 쓸 수 있게 미리 넣어 둔 것
  red: { color: '#ff7f7f', image: '/rooms/red.png' },
  melon: { color: '#ff9db0', image: '/rooms/melon.png' },
  frog: { color: '#4fd3d6', image: '/rooms/frog.png' },
  party: { color: '#ffd84d', image: '/rooms/party.png' },
}
