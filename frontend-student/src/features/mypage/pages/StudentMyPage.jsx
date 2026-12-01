import './StudentMyPage.css'

// G024 マイページ画面（studentMyPage）
// 主なAPI（仮）: F-1 マイページ（getMe。api/me.js）。「新着〇件」は E-1 受け取り申請一覧（getApplications）から数える
// 11/28: 画面の中の仮データをやめて、api から取る形にした（仮データは mock/me.js・mock/applications.js）
// 12/1: 見た目を、ログイン画面・ホームと同じ雰囲気にした（ゆっくり動く色の背景＋少し透けた白いカード）。
//       アイコンを lucide-react からインラインの svg に変えた。項目・遷移先は前と同じ。

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ScreenLayout from '../../../components/ScreenLayout'
import SoftBackground from '../../../components/SoftBackground'
import { getMe } from '../../../api/me'
import { getApplications, isNewResult } from '../../../api/applications'

// ---------------------------------------------------------------
// アイコン（インラインの svg。形は前の lucide のアイコンに近いもの）
// ---------------------------------------------------------------
const svgProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

function UserIcon() {
  return (
    <svg {...svgProps} width="34" height="34" strokeWidth="1.8">
      <circle cx="12" cy="8" r="4.5" />
      <path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5" />
    </svg>
  )
}

// 自分の投稿一覧（紙飛行機）
function SendIcon() {
  return (
    <svg {...svgProps}>
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4 20-7z" />
    </svg>
  )
}

// 受け取り申請一覧（吹き出し）
function ChatIcon() {
  return (
    <svg {...svgProps}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

// 感謝メッセージボックス（封筒）
function MailIcon() {
  return (
    <svg {...svgProps}>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="m2 7 10 6 10-6" />
    </svg>
  )
}

// パスワード再設定（鍵）
function KeyIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="m10.7 12.3 9.8-9.8" />
      <path d="m16 7 3 3" />
      <path d="m19 4 2 2" />
    </svg>
  )
}

// ログアウト（扉から出る矢印）
function LogOutIcon() {
  return (
    <svg {...svgProps}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg {...svgProps} width="18" height="18" className="mypage-chevron">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

// メニュー1行（左に色つきの四角いアイコン、右に「>」）
function MenuRow({ icon, color, label, badge, onClick }) {
  return (
    <button type="button" className="mypage-menu-row" onClick={onClick}>
      <span className={`mypage-menu-icon ${color}`}>{icon}</span>
      <span className="mypage-menu-label">{label}</span>
      {badge}
      <ChevronIcon />
    </button>
  )
}

export default function StudentMyPage() {
  const navigate = useNavigate()

  // ログイン中の人の情報（F-1）。me = { nickname, iconNumber }。読み込むまでは null
  const [me, setMe] = useState(null)
  const [error, setError] = useState('')
  // 受け取り申請一覧の「新着〇件」= G033 で NEW マークが付く申請（結果が出ていて、まだ見ていない申請）の数
  // ※ 「新着〇件」は外部設計書に無い（前の画面にあったので残した。G024-3）
  const [newRequestCount, setNewRequestCount] = useState(0)

  useEffect(() => {
    let ignore = false // 画面を離れたあとに届いた結果は使わない
    getMe()
      .then((data) => {
        if (!ignore) setMe(data)
      })
      .catch(() => {
        if (!ignore) setError('読み込めませんでした。時間をおいて、もう一度お試しください。')
      })
    // 件数は読めなくても、画面は使えるので、エラーは出さない（0件のまま。仮）
    getApplications()
      .then((applications) => {
        if (!ignore) setNewRequestCount(applications.filter(isNewResult).length)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  const nickname = me ? me.nickname : ''
  // アイコンの画像は未定（users.icon_number は番号だけ）。いまは全員、仮の人型アイコンを出す
  const userIcon = null

  // 自分の投稿一覧（G027）
  const myPost = () => {
    navigate('/mypage/posts')
  }

  // 受け取り申請一覧（G033）
  const myRequests = () => {
    navigate('/mypage/applications')
  }

  // 感謝メッセージボックス（G032）
  const thankYouMessages = () => {
    navigate('/mypage/messages')
  }

  // パスワード再設定（G025）
  const resetPassword = () => {
    navigate('/mypage/password')
  }

  // ログアウト確認画面（G038）
  const logout = () => {
    navigate('/mypage/logout')
  }

  return (
    <ScreenLayout
      className="mypage-layout"
      title="マイページ"
      bottomNav="mypage"
      background="gray"
      contentClassName="mypage-content"
      // 背景のやわらかい色の丸（ログイン画面・ホームと同じ。12/1）
      overlay={<SoftBackground light />}
    >
      {/* ユーザー情報 */}
      <section className="mypage-profile" aria-label="ユーザー情報">
        {/* ユーザーアイコン（画像は未定。いまは全員、仮の人型アイコン） */}
        <div className="mypage-avatar">
          {userIcon ? <img src={userIcon} alt="ユーザーアイコン" /> : <UserIcon />}
        </div>
        <div className="mypage-profile-text">
          <p className="mypage-profile-label">ニックネーム</p>
          {/* 読み込み中は「…」 */}
          <p className="mypage-nickname">{me ? nickname : '…'}</p>
        </div>
      </section>

      {/* 読み込めなかったとき */}
      {error && (
        <p className="mypage-error" role="alert">
          {error}
        </p>
      )}

      {/* メニュー一覧 */}
      <nav className="mypage-menu" aria-label="マイページのメニュー">
        <MenuRow icon={<SendIcon />} color="blue" label="自分の投稿一覧" onClick={myPost} />
        <MenuRow
          icon={<ChatIcon />}
          color="mint"
          label="受け取り申請一覧"
          onClick={myRequests}
          // 新着がある場合のみ件数を表示
          badge={newRequestCount > 0 && <span className="mypage-new-badge">新着{newRequestCount}件</span>}
        />
        <MenuRow icon={<MailIcon />} color="rose" label="感謝メッセージボックス" onClick={thankYouMessages} />
        <MenuRow icon={<KeyIcon />} color="amber" label="パスワード再設定" onClick={resetPassword} />
      </nav>

      {/* ログアウト（ほかのメニューと離して置く） */}
      <nav className="mypage-menu" aria-label="ログアウト">
        <MenuRow icon={<LogOutIcon />} color="gray" label="ログアウト" onClick={logout} />
      </nav>
    </ScreenLayout>
  )
}
