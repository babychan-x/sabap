// G063 パスワード変更完了 / features/auth/pages/AdminChangePasswordComplete.jsx / API なし
import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import { CheckIcon } from '../../../components/AdminIcons'
import './AdminChangePasswordComplete.css'

const ROUTES = { home: '/home' }

export default function AdminChangePasswordComplete() {
  const navigate = useNavigate()

  return (
    <div className="admin-page admin-change-password-complete-page">
      <AdminHeader title="パスワード変更" />
      <main className="admin-main">
        <div className="admin-container-narrow admin-complete admin-change-password-complete">
          <div className="admin-complete-icon">
            <CheckIcon />
          </div>
          <h2 className="admin-complete-heading">変更が<br />完了しました</h2>
          <p className="admin-complete-text">
            パスワードの変更が正常に完了しました。<br />
            引き続きシステムをご利用いただけます。
          </p>
          {/* イベント1: G048 管理者ホームに戻る。 */}
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-large admin-btn-block"
            onClick={() => navigate(ROUTES.home, { replace: true })}
          >
            ホームに戻る
          </button>
        </div>
      </main>
    </div>
  )
}
