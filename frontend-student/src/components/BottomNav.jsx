import { Link, useNavigate } from 'react-router-dom'
import './BottomNav.css'

// 下タブ（ホーム・投稿・マイページ）。画面の一番下に固定して表示する。
// 見た目は G027（StudentMyPostList）の下タブと同じ（デザイン担当の画面に合わせた）。
// 使い方: <BottomNav active="home" />  （active: 'home' / 'post' / 'mypage'。選択中のタブが青くなる）
//
// ※ 下タブは画面の下に重なって表示されるので、使う画面では、スクロールする部分の下に
//   64px 以上の余白（padding-bottom）を空けておく（G027 は 88px）。
// ※ 親の要素（スマホ枠）に position: relative が必要（G025〜G029 の枠には付いている）。

// タブの中身（遷移先は App.jsx のルーティングと同じ）
const TABS = [
  {
    key: 'home',
    label: 'ホーム',
    to: '/home', // G011 投稿一覧
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
      </svg>
    ),
  },
  {
    key: 'post',
    label: '投稿',
    to: '/post', // G021 落とし物投稿
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
        <circle cx="12" cy="13" r="3"></circle>
      </svg>
    ),
  },
  {
    key: 'mypage',
    label: 'マイページ',
    to: '/mypage', // G024 マイページ
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
      </svg>
    ),
  },
]

// 投稿画面（G021）の枠に付いている目印のクラス（StudentPostItem.jsx の ScreenLayout の className）
const POST_SCREEN_SELECTOR = '.screen-layout.post-item-layout'

// 新しい画面が表示されるまで待つ（最大 0.6 秒）。View Transitions は、この待ちが終わってから「新しい画面」を写す。
// ※ 切り替えの準備中は、ブラウザが描画を止めるので、requestAnimationFrame（次の描画のときに呼ばれる）は使えない。
//   setTimeout で、10ミリ秒ごとに調べる（12/1 に直した。前は requestAnimationFrame で、数秒固まっていた）
function waitForScreen(selector) {
  return new Promise((resolve) => {
    const start = performance.now()
    const check = () => {
      if (document.querySelector(selector) || performance.now() - start > 600) {
        resolve()
      } else {
        setTimeout(check, 10)
      }
    }
    check()
  })
}

export default function BottomNav({ active }) {
  const navigate = useNavigate()

  // 「投稿」タブを押したとき（12/1）：いまの画面の上に、投稿画面が下から重なってスライドしてくる。
  // ブラウザの View Transitions（document.startViewTransition）で、切り替える前の画面を写真のように残し、
  // その上に新しい画面を下から出す（動きは ScreenLayout.css の html.vt-slide-up）。
  // この機能がないブラウザでは、投稿画面だけが下から出る、前の動きにする（state の slideUp）。
  const handlePostClick = (e) => {
    if (active === 'post') return // すでに投稿画面にいるときは、ふつうに動く
    e.preventDefault()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      navigate('/post')
      return
    }
    if (!document.startViewTransition) {
      navigate('/post', { state: { slideUp: true } })
      return
    }
    const root = document.documentElement
    root.classList.add('vt-slide-up')
    const transition = document.startViewTransition(() => {
      navigate('/post')
      return waitForScreen(POST_SCREEN_SELECTOR)
    })
    transition.finished.finally(() => root.classList.remove('vt-slide-up'))
  }

  return (
    <nav className="bottom-nav" aria-label="メインメニュー">
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          to={tab.to}
          className={`bottom-nav-item ${tab.key === active ? 'active' : ''}`}
          aria-current={tab.key === active ? 'page' : undefined}
          onClick={tab.key === 'post' ? handlePostClick : undefined}
        >
          {/* アイコンの入れ物（選んでいるタブは、アイコンのふちが青く光る。12/1 追加） */}
          <span className="bottom-nav-icon">{tab.icon}</span>
          <span>{tab.label}</span>
        </Link>
      ))}
    </nav>
  )
}
