// G064 ログアウト確認 / features/auth/pages/AdminLogoutConfirm.jsx / H-9（仮）
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { logoutAdmin } from '../../../api/auth'
import AdminHeader from '../../../components/AdminHeader'
import { LogoutIcon } from '../../../components/AdminIcons'
import './AdminLogoutConfirm.css'

const ROUTES = { home: '/home', login: '/login' }
// 通信失敗時の文言は仮。
const LOGOUT_ERROR = 'ログアウトできませんでした。時間をおいて、もう一度お試しください。'

export default function AdminLogoutConfirm() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // イベント2: ログアウトが成功したら G040 に進む。
  async function handleLogout() {
    if (loading) return
    setLoading(true)
    setError('')
    try {
      await logoutAdmin()
      navigate(ROUTES.login, { replace: true })
    } catch {
      setError(LOGOUT_ERROR)
      setLoading(false)
    }
  }

  return (
    <div className="admin-page admin-logout-page">
      {/* イベント1: ログアウトせずに G048 へ戻る。 */}
      <AdminHeader title="ログアウト" onBack={() => navigate(ROUTES.home)} backDisabled={loading} />
      <main className="admin-main">
        <div className="admin-container-narrow admin-complete admin-logout-content">
          {/* アイコンは、ホームの「ログアウト」と同じ灰色の扉の絵（12/11） */}
          <div className="admin-complete-icon admin-logout-icon">
            <LogoutIcon size={34} />
          </div>
          <h2 className="admin-complete-heading">ログアウトしますか？</h2>
          <p className="admin-complete-text">
            ログアウトすると、この端末では<br />再度ログインするまでご利用いただけません。
          </p>
          {error && <p className="admin-error-summary" role="alert">{error}</p>}
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-large admin-btn-block"
            onClick={handleLogout}
            disabled={loading}
          >
            {loading ? 'ログアウト中…' : 'ログアウト'}
          </button>
        </div>
      </main>
    </div>
  )
}
