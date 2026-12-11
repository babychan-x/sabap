// G058 無効化確認 / features/account/pages/AdminDeactivateConfirm.jsx / L-3（仮）
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { deactivateAdminAccount } from '../../../api/accounts'
import AdminHeader from '../../../components/AdminHeader'
import { UserXIcon } from '../../../components/AdminIcons'
import './AdminDeactivateConfirm.css'

const ROUTES = { input: '/deactivate', complete: '/deactivate/complete' }
// 実行時のエラー文言は仮。
const DEACTIVATION_ERRORS = {
  NOT_FOUND: '無効化する管理者アカウントが見つかりません。',
  ALREADY_DISABLED: 'この管理者アカウントは既に無効化されています。',
  TARGET_IS_OWNER: '管理責任者のアカウントは無効化できません。',
  FORBIDDEN: '管理者アカウントを無効化できるのは管理責任者のみです。',
  DEACTIVATION_UNAVAILABLE: '現在、無効化はモックでのみ確認できます。',
}

export default function AdminDeactivateConfirm() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const account = state?.account

  if (!account?.email || !account?.adminName) return <Navigate to={ROUTES.input} replace />

  // イベント1: 入力済みのメールアドレスを持って G057 へ戻る。
  function backToInput() {
    navigate(ROUTES.input, { replace: true, state: { account } })
  }

  // イベント2: 無効化できたときだけ G059 へ進む。
  async function confirmDeactivation() {
    if (loading) return
    setLoading(true)
    setError('')

    try {
      await deactivateAdminAccount(account.email)
      navigate(ROUTES.complete, { replace: true })
    } catch (failure) {
      setError(DEACTIVATION_ERRORS[failure.message] ?? '管理者アカウントを無効化できませんでした。')
      setLoading(false)
    }
  }

  return (
    <div className="admin-page admin-deactivate-confirm-page">
      <AdminHeader title="管理者アカウントの無効化確認" onBack={backToInput} backDisabled={loading} />
      <main className="admin-main">
        <div className="admin-container-narrow admin-deactivate-confirm-content">
          <div className="admin-intro">
            <div className="admin-intro-icon"><UserXIcon /></div>
            <h2 className="admin-intro-heading">無効化を適用する管理者のアカウント</h2>
          </div>
          <div className="admin-card admin-form-card">
            <dl className="admin-detail-list admin-deactivate-confirm-account">
              <div className="admin-detail-row">
                <dt>メールアドレス</dt>
                <dd>{account.email}</dd>
              </div>
              <div className="admin-detail-row">
                <dt>氏名</dt>
                <dd>{account.adminName}</dd>
              </div>
            </dl>
            {error && <p className="admin-error-summary" role="alert">{error}</p>}
            <button
              type="button"
              className="admin-btn admin-btn-primary admin-btn-large admin-btn-block"
              onClick={confirmDeactivation}
              disabled={loading}
            >
              {loading ? '無効化中…' : '無効化を適用'}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
