import './StudentLogoutConfirm.css'

// G038 ログアウト確認画面（studentLogoutConfirm）
// ※ 外部設計書 G038 の入出力項目・イベントに合わせている。
// 主なAPI（仮）: A-9 ログアウト（logoutStudent。api/auth.js）
// 置き場所: src/features/auth/pages/StudentLogoutConfirm.jsx（App.jsx: /mypage/logout）
// 12/1: 見た目を、ログイン画面・新規登録と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       アイコンを lucide-react からインラインの svg（AuthIllust の LogoutIllust）に変えた。文言・処理・遷移先は前と同じ。

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { logoutStudent } from '../../../api/auth'
import AuthLayout from '../../../components/AuthLayout'
import { LogoutIllust } from '../../../components/AuthIllust'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  myPage: '/mypage', // G024 マイページ
  login: '/login', // G001 ログイン
}

export default function StudentLogoutConfirm() {
  const navigate = useNavigate()

  // ログアウト中は、ボタンを押せないようにする
  const [loggingOut, setLoggingOut] = useState(false)

  // イベント1：ログアウトせずにマイページへ戻る
  const backToMyPage = () => {
    navigate(ROUTES.myPage, {
      replace: true,
    })
  }

  // イベント2：ログアウト → G001
  //   サーバーでログイン状態を消して（A-9）、ログイン画面へ（11/28 に「試運転用」をやめてつないだ）
  //   ※ 認証方式（セッションか JWT か）が未定。JWT なら、ここでフロントに持っているトークンも消す
  const logout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logoutStudent()
    } catch {
      // 失敗しても（通信できなかったなど）、ログイン画面へ進む（仮）。
      //   この画面に残しても、利用者にできることが無いため
    }
    navigate(ROUTES.login, {
      replace: true,
    })
  }

  return (
    <AuthLayout
      label="ログアウト"
      light
      // イベント1: 戻る（左上の丸いボタン）
      onBack={backToMyPage}
      backDisabled={loggingOut}
    >
      <div className="auth-icon">
        <LogoutIllust />
      </div>
      <h1 className="auth-title">ログアウトしますか？</h1>
      <p className="auth-lead logout-confirm-lead">
        ログアウトすると、この端末では
        <br />
        再度ログインするまでご利用いただけません。
      </p>

      {/* イベント2: ログアウト */}
      <button
        type="button"
        id="logoutButton"
        className="auth-btn-primary"
        onClick={logout}
        disabled={loggingOut}
      >
        {loggingOut ? 'ログアウト中…' : 'ログアウト'}
      </button>
    </AuthLayout>
  )
}
