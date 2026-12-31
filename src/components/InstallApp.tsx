import { install, useInstallWay } from '../lib/install'

const GUIDES = {
  ios: '공유 버튼을 누르고 "홈 화면에 추가"를 선택하세요. 설치한 앱에서는 닉네임과 PIN을 한 번 더 입력해야 해요.',
  android: '브라우저 메뉴(⋮)에서 "홈 화면에 추가"나 "앱 설치"를 선택하세요.',
  inApp: '여기서는 설치할 수 없어요. Safari나 Chrome에서 이 주소를 열어 주세요.',
}

export default function InstallApp() {
  const way = useInstallWay()
  if (way === 'none') return null

  return (
    <>
      <h2>앱으로 설치</h2>
      <div className="card install">
        {way === 'prompt' ? (
          <button type="button" className="secondary" onClick={() => void install()}>
            설치하기
          </button>
        ) : (
          <p>{GUIDES[way]}</p>
        )}
      </div>
    </>
  )
}
