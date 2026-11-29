// G042 メール送信完了画面（adminResetPasswordMailSent）
// 主なAPI: なし（G041 でメールを送ったあとに表示するだけの画面）
// 置き場所: src/features/auth/pages/AdminResetPasswordMailSent.jsx（App.jsx: /reset-password/mail-sent）
// 見た目: 旧スライド a-06（レイアウトの参考）。完了画面の形は、共通の admin-complete（学生用 G026・G031 と同じ）
// 11/29 作成（ユーザーとClaude）

import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import './AdminResetPasswordMailSent.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G040 ログイン
}

// メールが送られたことを表すアイコン（封筒とチェック）
function MailCheckIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 12.5V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9"></path>
      <polyline points="22,6 12,13 2,6"></polyline>
      <polyline points="16 19 18 21 22 17"></polyline>
    </svg>
  )
}

export default function AdminResetPasswordMailSent() {
  const navigate = useNavigate()

  return (
    <div className="admin-page">
      {/* 画面名は旧スライド a-06 の「パスワードを忘れた方」。完了画面なので、戻るボタンは出さない */}
      <AdminHeader title="パスワードを忘れた方" />

      <main className="admin-main">
        <div className="admin-container-narrow">
          {/* 文言は旧スライド a-06（設計書に記載なし） */}
          <div className="admin-complete mail-sent-complete">
            <div className="admin-complete-icon">
              <MailCheckIcon />
            </div>
            <h2 className="admin-complete-heading">
              メール送信が
              <br />
              完了しました
            </h2>
            <p className="admin-complete-text">
              パスワード再設定用のURLを送信しました。
              <br />
              届かない場合は、時間をおいてから、もう一度お試しください。
            </p>

            {/* 項目1: ログイン画面に戻る（イベント1 → G040） */}
            <button type="button" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" onClick={() => navigate(ROUTES.login)}>
              ログイン画面に戻る
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
