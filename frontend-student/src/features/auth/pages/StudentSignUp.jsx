// G002 新規メールアドレス入力画面（studentSignUp）
// ※ 外部設計書 第2.0版 G002 の入出力項目・イベントに合わせている。
// 主なAPI（仮）: A-2 新規登録用メールの送信（sendSignUpMail。api/auth.js）
// 置き場所: src/features/auth/pages/StudentSignUp.jsx（App.jsx: /signup）
// 12/1: 見た目を G001 ログイン画面と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       入力チェック・送信・遷移先は前と同じ。

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './StudentSignUp.css'
import AuthLayout from '../../../components/AuthLayout'
import { EnvelopeIllust } from '../../../components/AuthIllust'
import { sendSignUpMail } from '../../../api/auth'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G001 ログイン
  mailSent: '/signup/mail-sent', // G003 メール送信完了
}

// 大学指定のドメイン（12/1 ユーザーの指示）。この後ろに付いていれば、@ より前は何でも通す
const UNIVERSITY_DOMAIN = '@ms.dendai.ac.jp'
const DOMAIN_ERROR = `大学指定のメールアドレス（${UNIVERSITY_DOMAIN}）を入力してください。`

// 入力チェック（サーバー側でも同じチェックをする）。文言は設計書に記載がないため仮
// 大文字・小文字は区別しない（MS.DENDAI.AC.JP でも通す）
function validate(email) {
  if (email === '') return 'メールアドレスを入力してください。'
  if (email.length > 254) return 'メールアドレスは254文字以下で入力してください。'
  const lower = email.toLowerCase()
  // @ より前が空（「@ms.dendai.ac.jp」だけ）のときも、エラーにする
  if (!lower.endsWith(UNIVERSITY_DOMAIN) || lower.length === UNIVERSITY_DOMAIN.length) {
    return DOMAIN_ERROR
  }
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

export default function StudentSignUp() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  // fieldError = 入力欄のエラー（形式・ドメイン）。formError = 欄に関係ないエラー（通信できなかったなど）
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

  // イベント2: メールを送信する → G003（studentSignUpMailSent）
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (sending) return
    setFormError('')

    const inputEmail = email.trim()
    const message = validate(inputEmail)
    if (message) {
      setFieldError(message)
      return
    }

    setSending(true)
    try {
      await sendSignUpMail(inputEmail)
      navigate(ROUTES.mailSent)
    } catch (err) {
      // 設計書: 形式不正・大学指定ドメインでない場合は自画面にエラーを表示。
      // 「登録済み」のエラー表示は、11/29 のチームの決定で廃止した（登録状況にかかわらず G003 へ進む。
      //   登録済みかどうかを他人が調べられないようにするため）。サーバーも、登録済みでも成功を返す想定
      if (err.message === 'INVALID_DOMAIN') {
        setFieldError(DOMAIN_ERROR)
      } else {
        setFormError('メールを送信できませんでした。時間をおいて、もう一度お試しください。')
      }
      setSending(false)
    }
  }

  return (
    <AuthLayout
      label="新規登録"
      // イベント1: 戻る → G001（studentLogin）。入力内容は破棄
      onBack={() => navigate(ROUTES.login)}
      backDisabled={sending}
    >
      <div className="auth-icon">
        <EnvelopeIllust />
      </div>
      <h1 className="auth-title">新規登録</h1>
      <p className="auth-lead">
        学内メールアドレスを入力してください。
        <br />
        パスワード設定用のURLをお送りします。
      </p>

      <form className="signup-form" onSubmit={handleSubmit} noValidate>
        <label className="auth-sr-only" htmlFor="signup-email">
          学内メールアドレス
        </label>
        <div className={`auth-input-group ${fieldError ? 'has-error' : ''}`}>
          <span className="auth-input-icon">
            <MailIcon />
          </span>
          <input
            id="signup-email"
            className="auth-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            placeholder="学内メールアドレス"
            value={email}
            onChange={handleChange}
            aria-invalid={fieldError ? 'true' : 'false'}
            aria-describedby={fieldError ? 'signup-email-error' : undefined}
          />
        </div>
        {fieldError && (
          <p id="signup-email-error" className="auth-error" role="alert">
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
