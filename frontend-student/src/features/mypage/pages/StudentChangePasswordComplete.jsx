import './StudentChangePasswordComplete.css'

// G026 パスワード変更完了画面（studentChangePasswordComplete）
// ※ 外部設計書 G026 の入出力項目・イベントに合わせている。
// 主なAPI（仮）: なし（G025 でパスワードを変更したあとに表示するだけの画面）
// 置き場所: src/features/mypage/pages/StudentChangePasswordComplete.jsx（App.jsx: /mypage/password/complete）
// 12/1: 見た目を、ログイン画面・新規登録と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       文言・遷移先は前と同じ。完了画面なので戻るボタンは出さない。

import { useNavigate } from 'react-router-dom'
import AuthLayout from '../../../components/AuthLayout'
import { LockDoneIllust } from '../../../components/AuthIllust'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  mypage: '/mypage', // G024 マイページ
}

export default function StudentChangePasswordComplete() {
  const navigate = useNavigate()

  return (
    <AuthLayout label="パスワード変更完了" light>
      <div className="auth-icon">
        <LockDoneIllust />
      </div>
      {/* 第3.0版の画面名「パスワード変更完了画面」に合わせて、「再設定」→「変更」にした（12/02。文言は設計書に記載なし・仮） */}
      <h1 className="auth-title">
        変更が
        <br />
        完了しました
      </h1>
      <p className="auth-lead change-password-complete-lead">
        パスワードの変更が正常に完了しました。
        <br />
        引き続きシステムをご利用いただけます。
      </p>

      {/* マイページに戻る → G024 */}
      <button type="button" className="auth-btn-primary" onClick={() => navigate(ROUTES.mypage)}>
        マイページに戻る
      </button>
    </AuthLayout>
  )
}
