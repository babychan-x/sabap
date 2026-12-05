// G044 再設定完了画面（adminResetPasswordComplete）
// 主なAPI: なし（G043 でパスワードを再設定したあとに表示するだけの画面）
// 置き場所: src/features/auth/pages/AdminResetPasswordComplete.jsx（App.jsx: /reset-password/complete）
// 見た目: 外部設計書 第3.0版の画像 G044（レイアウトの参考）。完了画面の形は、共通の admin-complete（G042 と同じ）
// 12/05 作成（ユーザーとClaude）

import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import { CheckIcon } from '../../../components/AdminIcons'
import './AdminResetPasswordComplete.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G040 ログイン
}

export default function AdminResetPasswordComplete() {
  const navigate = useNavigate()

  return (
    <div className="admin-page">
      {/* 画面名は画像（G044）のヘッダーの「再設定完了」。完了画面なので、戻るボタンは出さない */}
      <AdminHeader title="再設定完了" />

      <main className="admin-main">
        <div className="admin-container-narrow">
          {/* 文言は画像 G044 から（設計書の項目一覧には無い） */}
          <div className="admin-complete reset-complete">
            <div className="admin-complete-icon">
              <CheckIcon />
            </div>
            <h2 className="admin-complete-heading">
              再設定が
              <br />
              完了しました
            </h2>
            <p className="admin-complete-text">
              パスワードの再設定が正常に完了しました。
              <br />
              引き続きシステムをご利用いただけます。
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
