// G043 パスワード再設定画面（AdminResetPassword（案）。設計書にファイル名の記載なし。内部設計書 第12章 3）
// 主なAPI（仮）: H-3 再設定リンクの検証（verifyResetToken。開いたとき）、H-4 パスワード再設定（resetPassword）。api/auth.js
// 置き場所: src/features/auth/pages/AdminResetPassword.jsx（App.jsx: /reset-password?token=）
// 見た目: 外部設計書 第3.0版の画像 G043（レイアウトの参考）。色・入力欄・ボタンは管理者用の共通 CSS。G041 とそろえた
// 入力チェック・エラー文は、学生用 G009（パスワード再設定）と同じ（12/05 作成。ユーザーとClaude）

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import { EyeIcon, LockIcon } from '../../../components/AdminIcons'
import { resetPassword, verifyResetToken } from '../../../api/auth'
import './AdminResetPassword.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  complete: '/reset-password/complete', // G044 再設定完了
  linkError: '/link-error', // G065 リンクエラー（※ 12/05 時点では、まだ仮の画面）
}

// 新しいパスワードのルール（設計書 G043: 半角英字・数字を含む8〜64文字。使える記号は画像の説明文の !@_#$%&*）
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9!@_#$%&*]{8,64}$/

// 入力チェック。欄ごとのエラー文を返す（文言は学生用 G009 と同じ。設計書に記載なし・仮）
function validate(values) {
  const errors = {}
  if (!values.password) {
    errors.password = 'パスワードを入力してください。'
  } else if (!PASSWORD_PATTERN.test(values.password)) {
    errors.password = 'パスワードは半角英字・数字を含む8〜64文字で入力してください。'
  }
  if (!values.passwordConfirm) {
    errors.passwordConfirm = '確認用のパスワードを入力してください。'
  } else if (values.password && values.passwordConfirm !== values.password) {
    errors.passwordConfirm = 'パスワードが一致しません。'
  }
  return errors
}

// パスワードの入力欄1つ分（ラベル・必須バッジ・入力・表示切り替え・エラー）
function PasswordField({ id, label, placeholder, value, onChange, show, onToggle, error }) {
  return (
    <div className="admin-field">
      <div className="admin-label-row">
        <span className="admin-badge-required">必須</span>
        <label className="admin-label" htmlFor={id}>
          {label}
        </label>
      </div>
      <div className={`admin-input-wrapper ${error ? 'has-error' : ''}`}>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className="admin-input"
          placeholder={placeholder}
          autoComplete="new-password"
          maxLength={64}
          value={value}
          onChange={onChange}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {/* 入力内容は伏せ字で表示する（設計書）。目のボタンで見られるようにした（画像にある） */}
        <button
          type="button"
          className="reset-password-eye"
          onClick={onToggle}
          aria-label={show ? 'パスワードを隠す' : 'パスワードを表示する'}
        >
          <EyeIcon hidden={!show} />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="admin-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default function AdminResetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // 再設定用URL（メールのリンク）の ?token=
  const token = searchParams.get('token')

  const [values, setValues] = useState({ password: '', passwordConfirm: '' })
  const [show, setShow] = useState({ password: false, passwordConfirm: false })
  // errors: 欄ごとのエラー（項目4 エラーメッセージ）。formError: 欄に関係ないエラー（通信できなかったなど）
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)

  // 開いたとき: 再設定用URLのトークンを検証する（H-3）。無効・期限切れなら G065 へ（CLAUDE.md §4 の型。学生用 G009 と同じ）
  useEffect(() => {
    let ignore = false // 画面を離れたあとに届いた結果は使わない
    verifyResetToken(token).catch(() => {
      if (!ignore) navigate(ROUTES.linkError, { replace: true })
    })
    return () => {
      ignore = true
    }
  }, [token, navigate])

  // 入力したとき: 値を更新して、その欄のエラーを消す
  const handleChange = (key) => (e) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
    setFormError('')
  }

  // 目のボタン: パスワードの表示・非表示を切り替える
  const handleToggle = (key) => () => {
    setShow((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // イベント1: パスワードを変更する → G044
  async function handleSubmit(e) {
    e.preventDefault()
    if (sending) return
    setFormError('')
    const nextErrors = validate(values)
    // 不備がある場合は、自画面にエラーメッセージを表示する（設計書 イベント1）
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSending(true)
    try {
      // 登録されているパスワードを更新する（使った再設定用URLを無効にするのは、サーバーの仕事）
      await resetPassword(token, values.password)
      // replace: 完了のあとに「戻る」で、この入力画面に戻らないようにする
      navigate(ROUTES.complete, { replace: true })
    } catch (err) {
      // 再設定用URLが期限切れ・無効の場合は G065 へ（設計書 イベント1）
      if (err.message === 'LINK_INVALID') {
        navigate(ROUTES.linkError, { replace: true })
        return
      }
      setFormError('パスワードを変更できませんでした。時間をおいて、もう一度お試しください。')
      setSending(false)
    }
  }

  return (
    <div className="admin-page">
      {/* 画面名は画像（G043）のヘッダーの「パスワードを忘れた方」。メールのリンクから開く画面なので、戻るボタンは出さない（画像にもない） */}
      <AdminHeader title="パスワードを忘れた方" />

      <main className="admin-main">
        <div className="admin-container-narrow">
          {/* 説明（文言は画像 G043 から。設計書の項目一覧には無い） */}
          <div className="admin-intro">
            <div className="admin-intro-icon">
              <LockIcon />
            </div>
            <h2 className="admin-intro-heading">新しいパスワードを設定してください</h2>
            <p className="admin-intro-lead">半角英字・数字を含む8文字以上（記号 !@_#$%&* の使用可能）</p>
          </div>

          <form className="admin-card admin-form-card" onSubmit={handleSubmit} noValidate>
            {formError && (
              <p className="admin-error-summary" role="alert">
                {formError}
              </p>
            )}

            {/* 項目1: 新しいパスワード */}
            <PasswordField
              id="password"
              label="新しいパスワード"
              placeholder="新しいパスワードを入力"
              value={values.password}
              onChange={handleChange('password')}
              show={show.password}
              onToggle={handleToggle('password')}
              error={errors.password}
            />

            {/* 項目2: 新しいパスワード（確認用） */}
            <PasswordField
              id="passwordConfirm"
              label="新しいパスワード（確認用）"
              placeholder="もう一度入力してください"
              value={values.passwordConfirm}
              onChange={handleChange('passwordConfirm')}
              show={show.passwordConfirm}
              onToggle={handleToggle('passwordConfirm')}
              error={errors.passwordConfirm}
            />

            {/* 項目3: パスワードを変更する（イベント1） */}
            <button type="submit" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" disabled={sending}>
              {sending ? '変更中…' : 'パスワードを変更する'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
