// G007 既存メールアドレス入力画面（studentResetPasswordRequest）
// ※ 外部設計書 第2.0版 G007 の入出力項目・イベントに合わせている。
// 主なAPI（仮）: A-5 再設定メールの送信（sendResetMail。api/auth.js）
// 置き場所: src/features/auth/pages/StudentResetPasswordRequest.jsx（App.jsx: /reset-password/request）
// 11/28: 「試運転用」（入力に関係なく G008 へ進む）をやめて、入力チェックと送信をつないだ
// 12/1: 見た目を G001 ログイン画面と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       入力チェック・送信・遷移先は前と同じ。

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './StudentResetPasswordRequest.css'
import AuthLayout from '../../../components/AuthLayout'
import { EnvelopeIllust } from '../../../components/AuthIllust'
import { sendResetMail } from '../../../api/auth'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G001 ログイン
  mailSent: '/reset-password/mail-sent', // G008 メール送信完了
}

// 送信できなかったとき（通信できなかったなど）に出す文（文言は設計書に記載なし。仮）
// ※ 「登録されていません」のエラー表示は、11/29 のチームの決定で廃止した（登録状況にかかわらず G008 へ進む）
const SEND_ERROR = 'メールを送信できませんでした。時間をおいて、もう一度お試しください。'

// 入力チェック（文言は設計書に記載がないため仮。前の版と同じ）
function validate(email) {
  if (!email) return 'メールアドレスを入力してください。'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '正しいメールアドレスを入力してください。'
  if (email.length > 254) return 'メールアドレスは254文字以内で入力してください。'
  return ''
}

// 入力欄の左の封筒アイコン
function MailIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <polyline points="3 7 12 13 21 7" />
    </svg>
  )
}

export default function StudentResetPasswordRequest() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  // fieldError = 入力欄のエラー（未入力・形式）。formError = 欄に関係ないエラー（通信できなかったなど）
  const [fieldError, setFieldError] = useState('')
  const [formError, setFormError] = useState('')
  // 送信中は、ボタンを押せないようにする
  const [sending, setSending] = useState(false)

  // 入力したとき：値を更新して、エラー表示を消す
  const handleChange = (e) => {
    setEmail(e.target.value)
    setFieldError('')
    setFormError('')
  }

  // イベント2: メールを送信する → G008
  const sendButton = async (e) => {
    e.preventDefault()
    if (sending) return
    setFormError('')

    const inputEmail = email.trim()
    const message = validate(inputEmail)
    if (message) {
      setFieldError(message)
      return
    }

    // 入力内容に問題がなければ、メールを送信して G008 へ
    setSending(true)
    try {
      await sendResetMail(inputEmail)
      navigate(ROUTES.mailSent)
    } catch {
      // 未登録でも G008 へ進む（11/29 チームの決定）。ここに来るのは、通信できなかったときなど
      setFormError(SEND_ERROR)
      setSending(false)
    }
  }

  return (
    <AuthLayout
      label="パスワードを忘れた方"
      // イベント1: 戻る → G001（studentLogin）
      onBack={() => navigate(ROUTES.login)}
      backDisabled={sending}
    >
      <div className="auth-icon">
        <EnvelopeIllust />
      </div>
      <h1 className="auth-title">パスワードを忘れた方</h1>
      <p className="auth-lead">
        登録している学内メールアドレスを
        <br />
        入力してください。
        <br />
        パスワード再設定用のURLを送信します。
      </p>

      <form className="reset-password-request-form" onSubmit={sendButton} noValidate>
        <label className="auth-sr-only" htmlFor="reset-request-email">
          学内メールアドレス
        </label>
        <div className={`auth-input-group ${fieldError ? 'has-error' : ''}`}>
          <span className="auth-input-icon">
            <MailIcon />
          </span>
          <input
            id="reset-request-email"
            className="auth-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            placeholder="学内メールアドレス"
            value={email}
            onChange={handleChange}
            aria-invalid={fieldError ? 'true' : 'false'}
            aria-describedby={fieldError ? 'reset-request-email-error' : undefined}
          />
        </div>
        {/* エラーメッセージ（入力内容に不備がある場合のみ表示） */}
        {fieldError && (
          <p id="reset-request-email-error" className="auth-error" role="alert">
            {fieldError}
          </p>
        )}
        {formError && (
          <p className="auth-form-error" role="alert">
            {formError}
          </p>
        )}

        <button type="submit" className="auth-btn-primary" disabled={sending}>
          {sending ? '送信中…' : 'メールを送信する'}
        </button>
      </form>
    </AuthLayout>
  )
}
