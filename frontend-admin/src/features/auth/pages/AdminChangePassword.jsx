// G062 パスワード変更 / features/auth/pages/AdminChangePassword.jsx / H-8（仮）
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { changeAdminPassword } from '../../../api/auth'
import AdminHeader from '../../../components/AdminHeader'
import { LockIcon } from '../../../components/AdminIcons'
import AdminPasswordField from '../../../components/AdminPasswordField'
import { PASSWORD_PATTERN, PASSWORD_RULE_TEXT, validateNewPassword } from '../../../utils/password'
import './AdminChangePassword.css'

const ROUTES = { home: '/home', complete: '/password/complete' }
const FIELDS = [
  { id: 'currentPassword', label: '現在のパスワード', placeholder: '現在のパスワードを入力', autoComplete: 'current-password' },
  { id: 'password', label: '新しいパスワード', placeholder: '新しいパスワードを入力' },
  { id: 'passwordConfirm', label: '新しいパスワード（確認用）', placeholder: 'もう一度入力してください' },
]

// 現在のパスワードのエラー文言は仮。
function validate({ currentPassword, password, passwordConfirm }) {
  const errors = validateNewPassword(password, passwordConfirm)
  if (!currentPassword) {
    errors.currentPassword = '現在のパスワードを入力してください。'
  } else if (!PASSWORD_PATTERN.test(currentPassword)) {
    errors.currentPassword = '現在のパスワードは半角英字・数字を含む8〜64文字で入力してください。'
  }
  return errors
}

export default function AdminChangePassword() {
  const navigate = useNavigate()
  const [values, setValues] = useState({ currentPassword: '', password: '', passwordConfirm: '' })
  const [visible, setVisible] = useState({})
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  function changeValue(id, value) {
    setValues((previous) => ({ ...previous, [id]: value }))
    setErrors((previous) => ({
      ...previous,
      [id]: undefined,
      ...(id === 'password' ? { passwordConfirm: undefined } : {}),
    }))
    setFormError('')
  }

  // イベント5・6: 変更できたときだけ G063 へ進む。
  async function handleSubmit(event) {
    event.preventDefault()
    if (loading) return
    setFormError('')
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setVisible({})
    setLoading(true)
    try {
      await changeAdminPassword(values.currentPassword, values.password)
      navigate(ROUTES.complete, { replace: true })
    } catch (error) {
      if (error.message === 'WRONG_CURRENT_PASSWORD') {
        setErrors({ currentPassword: '現在のパスワードが正しくありません。' })
      } else if (error.message === 'INVALID_NEW_PASSWORD') {
        setErrors({ password: '新しいパスワードは半角英字・数字を含む8〜64文字で入力してください。' })
      } else {
        setFormError('パスワードを変更できませんでした。時間をおいて、もう一度お試しください。')
      }
      setLoading(false)
    }
  }

  return (
    <div className="admin-page admin-change-password-page">
      {/* イベント1: G048 管理者ホームに戻る。 */}
      <AdminHeader title="パスワード変更" onBack={() => navigate(ROUTES.home)} backDisabled={loading} />
      <main className="admin-main">
        <div className="admin-container-narrow">
          <div className="admin-intro">
            <div className="admin-intro-icon"><LockIcon /></div>
            <h2 className="admin-intro-heading">新しいパスワードを設定してください</h2>
            <p className="admin-intro-lead">{PASSWORD_RULE_TEXT}</p>
          </div>
          <form className="admin-card admin-form-card" onSubmit={handleSubmit} noValidate>
            {formError && <p className="admin-error-summary" role="alert">{formError}</p>}
            <fieldset className="admin-change-password-fields" disabled={loading} aria-label="パスワード入力">
              {/* イベント2〜4: 欄ごとに表示・非表示を切り替える。 */}
              {FIELDS.map(({ id, ...field }) => (
                <AdminPasswordField
                  key={id}
                  id={id}
                  {...field}
                  value={values[id]}
                  onChange={(event) => changeValue(id, event.target.value)}
                  show={Boolean(visible[id])}
                  onToggle={() => setVisible((previous) => ({ ...previous, [id]: !previous[id] }))}
                  error={errors[id]}
                />
              ))}
            </fieldset>
            <button type="submit" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" disabled={loading}>
              {loading ? '変更中…' : 'パスワードを変更する'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
