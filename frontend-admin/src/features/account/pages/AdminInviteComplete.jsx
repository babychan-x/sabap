// G056 招待送信完了 / features/account/pages/AdminInviteComplete.jsx / API なし
import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import { MailCheckIcon } from '../../../components/AdminIcons'
import './AdminInviteComplete.css'

const ROUTES = { home: '/home' }

export default function AdminInviteComplete() {
  const navigate = useNavigate()

  return (
    <div className="admin-page admin-invite-complete-page">
      <AdminHeader title="管理者招待" />
      <main className="admin-main">
        <div className="admin-container-narrow admin-complete admin-invite-complete">
          <div className="admin-complete-icon">
            <MailCheckIcon />
          </div>
          <h2 className="admin-complete-heading">
            メール送信が<br />完了しました
          </h2>
          <p className="admin-complete-text">
            新規登録用URLが送信されました。<br />
            届かない場合は時間を空けたのち再度ご送信ください。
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
