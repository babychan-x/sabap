// G008 メール送信完了画面（studentResetPasswordMailSent）
// ※ 外部設計書 第2.0版 G008 に対応。ボタンが1つだけの画面。
// 主なAPI: なし
// 置き場所: src/features/auth/pages/StudentResetPasswordMailSent.jsx（App.jsx: /reset-password/mail-sent）
// 12/1: 見た目を G001 ログイン画面と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       文言・遷移先は前と同じ。完了画面なので戻るボタンは出さない。

import { useNavigate } from 'react-router-dom'
import './StudentResetPasswordMailSent.css'
import AuthLayout from '../../../components/AuthLayout'
import { MailSentIllust } from '../../../components/AuthIllust'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G001 ログイン
}

export default function StudentResetPasswordMailSent() {
  const navigate = useNavigate()

  return (
    <AuthLayout label="メール送信完了">
      <div className="auth-icon">
        <MailSentIllust />
      </div>
      <h1 className="auth-title">
        メール送信が
        <br />
        完了しました
      </h1>
      <p className="auth-lead reset-password-mail-sent-lead">
        パスワード再設定用URLが送信されました。
        <br />
        届かない場合は時間を空けたのち
        <br />
        再度ご送信ください。
      </p>

      {/* イベント1: ログイン画面に戻る → G001（studentLogin） */}
      <button type="button" className="auth-btn-primary" onClick={() => navigate(ROUTES.login)}>
        ログイン画面に戻る
      </button>
    </AuthLayout>
  )
}
