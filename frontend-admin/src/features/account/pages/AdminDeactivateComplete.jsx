// G059 無効化完了 / features/account/pages/AdminDeactivateComplete.jsx / API なし
import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import { CheckIcon } from '../../../components/AdminIcons'
import './AdminDeactivateComplete.css'

const ROUTES = { home: '/home' }

export default function AdminDeactivateComplete() {
  const navigate = useNavigate()

  return (
    <div className="admin-page admin-deactivate-complete-page">
      <AdminHeader title="管理者アカウントの無効化" />
      <main className="admin-main">
        <div className="admin-container-narrow admin-complete admin-deactivate-complete">
          <div className="admin-complete-icon">
            <CheckIcon />
          </div>
          <h2 className="admin-complete-heading">
            管理者アカウントの<br />無効化が完了しました
          </h2>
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
