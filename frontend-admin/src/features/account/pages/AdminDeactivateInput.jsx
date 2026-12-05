// G057 無効化先入力 / features/account/pages/AdminDeactivateInput.jsx / L-2（仮）
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getDeactivationTarget } from '../../../api/accounts'
import { getMe } from '../../../api/me'
import AdminHeader from '../../../components/AdminHeader'
import { CheckIcon } from '../../../components/AdminIcons'
import './AdminDeactivateInput.css'

const ROUTES = { home: '/home', confirm: '/deactivate/confirm' }
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// エラー文言は、仕様書で区別するよう定められた理由に合わせた仮の文言。
const ACCOUNT_ERRORS = {
  NOT_FOUND: 'このメールアドレスは管理者として登録されていません。',
  ALREADY_DISABLED: 'この管理者アカウントは既に無効化されています。',
  TARGET_IS_OWNER: '管理責任者のアカウントは無効化できません。',
}

function validate(email) {
  if (!email) return 'メールアドレスを入力してください。'
  if (email.length > 254) return 'メールアドレスは254文字以内で入力してください。'
  if (!EMAIL_PATTERN.test(email)) return '正しいメールアドレスを入力してください。'
  return ''
}

export default function AdminDeactivateInput() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [access, setAccess] = useState('loading')
  const [email, setEmail] = useState(state?.account?.email ?? '')
  const [fieldError, setFieldError] = useState('')
  const [lookupError, setLookupError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let ignore = false
    getMe().then(
      (admin) => { if (!ignore) setAccess(admin?.role === 'OWNER' ? 'allowed' : 'forbidden') },
      () => { if (!ignore) setAccess('error') },
    )
    return () => { ignore = true }
  }, [])

  // イベント2・3: 対象を確認し、無効化できるアカウントなら G058 に進む。
  async function handleSubmit(event) {
    event.preventDefault()
    if (access !== 'allowed' || loading) return

    const address = email.trim()
    const message = validate(address)
    setFieldError(message)
    setLookupError('')
    if (message) return

    setLoading(true)
    try {
      const account = await getDeactivationTarget(address)
      navigate(ROUTES.confirm, { state: { account } })
    } catch (error) {
      if (error.message === 'FORBIDDEN' || error.status === 403) {
        setAccess('forbidden')
      } else if (ACCOUNT_ERRORS[error.message]) {
        setFieldError(ACCOUNT_ERRORS[error.message])
      } else {
        setLookupError('アカウントを確認できませんでした。時間をおいて、もう一度お試しください。')
      }
      setLoading(false)
    }
  }

  return (
    <div className="admin-page admin-deactivate-input-page">
      {/* イベント1: G048 管理者ホームに戻る。 */}
      <AdminHeader title="管理者アカウントの無効化" onBack={() => navigate(ROUTES.home)} backDisabled={loading} />
      <main className="admin-main">
        <div className="admin-container-narrow">
          {access === 'loading' && <p className="admin-message" role="status">権限を確認中…</p>}
          {access === 'forbidden' && <p className="admin-message error" role="alert">管理者アカウントを無効化できるのは管理責任者のみです。</p>}
          {access === 'error' && <p className="admin-message error" role="alert">権限を確認できませんでした。</p>}
          {access === 'allowed' && (
            <>
              <div className="admin-intro">
                <div className="admin-deactivate-input-icon" aria-hidden="true"><CheckIcon size={52} /></div>
                <h2 className="admin-intro-heading">無効化を適用する管理者の<br />メールアドレスを入力してください</h2>
                <p className="admin-intro-lead">この操作は管理責任者のみ行えます。</p>
              </div>
              <form className="admin-deactivate-input-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-field">
                  <div className="admin-label-row">
                    <label className="admin-label" htmlFor="deactivate-email">メールアドレス</label>
                    {fieldError && <p id="deactivate-email-error" className="admin-field-error" role="alert">{fieldError}</p>}
                  </div>
                  <div className={`admin-input-wrapper${fieldError ? ' has-error' : ''}`}>
                    <input
                      id="deactivate-email"
                      className="admin-input"
                      type="email"
                      placeholder="メールアドレスを入力"
                      autoComplete="off"
                      required
                      disabled={loading}
                      value={email}
                      aria-invalid={Boolean(fieldError)}
                      aria-describedby={fieldError ? 'deactivate-email-error' : undefined}
                      onChange={(event) => {
                        setEmail(event.target.value)
                        setFieldError('')
                        setLookupError('')
                      }}
                    />
                  </div>
                </div>
                {lookupError && <p className="admin-error-summary" role="alert">{lookupError}</p>}
                <button type="submit" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" disabled={loading}>
                  {loading ? '確認中…' : '確認する'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
