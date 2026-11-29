// G041 既存メールアドレス入力画面（adminResetPasswordRequest）
// 主なAPI（仮）: H-2 パスワード再設定メールの送信（sendResetMail。api/auth.js）
// 置き場所: src/features/auth/pages/AdminResetPasswordRequest.jsx（App.jsx: /reset-password/request）
// 見た目: 旧スライド a-05（レイアウトの参考）。色・入力欄・ボタンは管理者用の共通 CSS。G040（ログイン）とそろえた
// 11/29 作成（ユーザーとClaude）

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import { sendResetMail } from '../../../api/auth'
import './AdminResetPasswordRequest.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G040 ログイン
  mailSent: '/reset-password/mail-sent', // G042 メール送信完了
}

// 送信APIのエラー → 画面に出す文（文言は設計書に記載なし。仮）
const SEND_ERRORS = {
  NOT_REGISTERED: 'このメールアドレスは、管理者として登録されていません。',
  DEACTIVATED: 'このメールアドレスの管理者アカウントは、無効化されています。',
}
const DEFAULT_SEND_ERROR = 'メールを送信できませんでした。時間をおいて、もう一度お試しください。'

// 入力チェック（設計書 G041: 必須・254文字以下・形式）。問題があればエラー文を返し、なければ空文字を返す。
// 文言は学生用 G007 と同じ（設計書に記載なし。仮）
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
function validate(email) {
  const value = email.trim()
  if (!value) return 'メールアドレスを入力してください。'
  if (value.length > 254) return 'メールアドレスは254文字以内で入力してください。'
  if (!EMAIL_PATTERN.test(value)) return '正しいメールアドレスを入力してください。'
  return ''
}

// 鍵のイラスト（旧スライド a-05 の絵をもとにした）
function LockIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" ry="2" fill="currentColor" fillOpacity="0.12"></rect>
      <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
      <circle cx="12" cy="15.5" r="1.3" fill="currentColor"></circle>
      <line x1="12" y1="16.5" x2="12" y2="18.5"></line>
    </svg>
  )
}

export default function AdminResetPasswordRequest() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  // errorMessage: 項目4 エラーメッセージ。sending: 送信中（ボタンを押せなくする）
  const [errorMessage, setErrorMessage] = useState('')
  const [sending, setSending] = useState(false)

  // イベント1: 戻る → G040（入力内容は破棄する）
  const backToLogin = () => {
    navigate(ROUTES.login)
  }

  // イベント2: メールを送信する → G042
  async function handleSubmit(e) {
    e.preventDefault()
    if (sending) return
    const message = validate(email)
    if (message) {
      setErrorMessage(message)
      return
    }

    setSending(true)
    setErrorMessage('')
    try {
      await sendResetMail(email.trim())
      // replace: 送信したあとに「戻る」で、この入力画面に戻らないようにする
      navigate(ROUTES.mailSent, { replace: true })
    } catch (err) {
      // 未登録・無効化された管理者のときは、この画面にエラーを出す（設計書 G041 イベント2）
      setErrorMessage(SEND_ERRORS[err.message] ?? DEFAULT_SEND_ERROR)
      setSending(false)
    }
  }

  return (
    <div className="admin-page">
      {/* 画面名は旧スライド a-05 の「パスワードを忘れた方」（設計書の画面名は「既存メールアドレス入力画面」） */}
      <AdminHeader title="パスワードを忘れた方" onBack={backToLogin} backDisabled={sending} />

      <main className="admin-main">
        <div className="admin-container-narrow">
          {/* 説明（文言は旧スライド a-05。設計書に記載なし） */}
          <div className="reset-request-intro">
            <div className="reset-request-icon">
              <LockIcon />
            </div>
            <h2 className="reset-request-heading">
              登録しているメールアドレスを
              <br />
              入力してください
            </h2>
            <p className="reset-request-lead">パスワード再設定用のURLを送信します</p>
          </div>

          <form className="admin-card reset-request-card" onSubmit={handleSubmit} noValidate>
            {/* 項目2: メールアドレス */}
            <div className="admin-field">
              <div className="admin-label-row">
                <span className="admin-badge-required">必須</span>
                <label className="admin-label" htmlFor="email">
                  メールアドレス
                </label>
              </div>
              <div className={`admin-input-wrapper ${errorMessage ? 'has-error' : ''}`}>
                <input
                  id="email"
                  type="email"
                  className="admin-input"
                  placeholder="メールアドレスを入力"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setErrorMessage('')
                  }}
                  aria-invalid={errorMessage ? 'true' : 'false'}
                  aria-describedby={errorMessage ? 'email-error' : undefined}
                />
              </div>
              {/* 項目4: エラーメッセージ（不備があるときだけ） */}
              {errorMessage && (
                <p id="email-error" className="admin-field-error" role="alert">
                  {errorMessage}
                </p>
              )}
            </div>

            {/* 項目3: メールを送信する（イベント2） */}
            <button type="submit" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" disabled={sending}>
              {sending ? '送信中…' : 'メールを送信する'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
