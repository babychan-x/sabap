// G010 再設定完了画面（studentResetPasswordComplete）
// ※ 外部設計書 第2.0版 G010 に対応。ボタンが1つだけの画面。
// 主なAPI: なし
// 置き場所: src/features/auth/pages/StudentResetPasswordComplete.jsx（App.jsx: /reset-password/complete）
// 12/1: 見た目を G001 ログイン画面と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       文言・遷移先は前と同じ。完了画面なので戻るボタンは出さない。

import { useNavigate } from 'react-router-dom'
import './StudentResetPasswordComplete.css'
import AuthLayout from '../../../components/AuthLayout'
import { LockDoneIllust } from '../../../components/AuthIllust'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G001 ログイン
}

export default function StudentResetPasswordComplete() {
  const navigate = useNavigate()

  return (
    <AuthLayout label="再設定完了">
      <div className="auth-icon">
        <LockDoneIllust />
      </div>
      <h1 className="auth-title">
        再設定が
        <br />
        完了しました
      </h1>
      <p className="auth-lead reset-password-complete-lead">
        パスワードの再設定が正常に完了しました。
        <br />
        引き続きシステムをご利用いただけます。
      </p>

      {/* イベント1: ログイン画面に戻る → G001（studentLogin） */}
      <button type="button" className="auth-btn-primary" onClick={() => navigate(ROUTES.login)}>
        ログイン画面に戻る
      </button>
    </AuthLayout>
  )
}
