// G055 招待 / features/account/pages/AdminInvite.jsx / L-1（仮）
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sendAdminInvitation } from '../../../api/invitations'
import { getMe } from '../../../api/me'
import AdminHeader from '../../../components/AdminHeader'
import { UserPlusIcon } from '../../../components/AdminIcons'
import './AdminInvite.css'

const ROUTES = { home: '/home', complete: '/invite/complete' }
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// エラー文言は G041 の入力チェックを参考にした仮の文言。
function validate(email) {
  if (!email) return 'メールアドレスを入力してください。'
  if (email.length > 254) return 'メールアドレスは254文字以内で入力してください。'
  if (!EMAIL_PATTERN.test(email)) return '正しいメールアドレスを入力してください。'
  return ''
}

export default function AdminInvite() {
  const navigate = useNavigate()
  const [access, setAccess] = useState('loading')
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [sendError, setSendError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let ignore = false
    getMe().then(
      (admin) => { if (!ignore) setAccess(admin?.role === 'OWNER' ? 'allowed' : 'forbidden') },
      () => { if (!ignore) setAccess('error') },
    )
    return () => { ignore = true }
  }, [])

  // イベント2・3: 入力を確認して招待を送信し、成功したら G056 に進む。
  async function handleSubmit(event) {
    event.preventDefault()
    if (access !== 'allowed' || sending) return

    const address = email.trim()
    const message = validate(address)
    setFieldError(message)
    setSendError('')
    if (message) return

    setSending(true)
    try {
      await sendAdminInvitation(address)
      navigate(ROUTES.complete, { replace: true })
    } catch (error) {
      if (error.message === 'ALREADY_REGISTERED') {
        setFieldError('このメールアドレスは既に管理者として登録されています。')
      } else if (error.message === 'FORBIDDEN' || error.status === 403) {
        setAccess('forbidden')
      } else {
        setSendError('招待メールを送信できませんでした。時間をおいて、もう一度お試しください。')
      }
      setSending(false)
    }
  }

  return (
    <div className="admin-page admin-invite-page">
      {/* イベント1: G048 管理者ホームに戻る。 */}
      <AdminHeader title="管理者アカウントの招待" onBack={() => navigate(ROUTES.home)} backDisabled={sending} />
      <main className="admin-main">
        <div className="admin-container-narrow">
          {access === 'loading' && <p className="admin-message" role="status">権限を確認中…</p>}
          {access === 'forbidden' && <p className="admin-message error" role="alert">招待を送信できるのは管理責任者のみです。</p>}
          {access === 'error' && <p className="admin-message error" role="alert">権限を確認できませんでした。</p>}
          {access === 'allowed' && (
            <>
              <div className="admin-intro">
                <div className="admin-intro-icon"><UserPlusIcon /></div>
                <h2 className="admin-intro-heading">被招待者のメールアドレスを<br />入力してください</h2>
                <p className="admin-intro-lead">新規登録用URLを送信します。送信できるのは管理責任者のみです。</p>
              </div>
              <form className="admin-card admin-form-card" onSubmit={handleSubmit} noValidate>
                <div className="admin-field">
                  <div className="admin-label-row">
                    <label className="admin-label" htmlFor="invite-email">メールアドレス</label>
                  </div>
                  <div className={`admin-input-wrapper${fieldError ? ' has-error' : ''}`}>
                    <input
                      id="invite-email"
                      className="admin-input"
                      type="email"
                      placeholder="メールアドレスを入力"
                      autoComplete="email"
                      required
                      disabled={sending}
                      value={email}
                      aria-invalid={Boolean(fieldError)}
                      aria-describedby={fieldError ? 'invite-email-error' : undefined}
                      onChange={(event) => {
                        setEmail(event.target.value)
                        setFieldError('')
                        setSendError('')
                      }}
                    />
                  </div>
                  {fieldError && <p id="invite-email-error" className="admin-field-error" role="alert">{fieldError}</p>}
                </div>
                {sendError && <p className="admin-error-summary" role="alert">{sendError}</p>}
                <button type="submit" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" disabled={sending}>
                  {sending ? '送信中…' : 'メールを送信する'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
