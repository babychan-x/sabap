// G009 パスワード再設定画面（studentResetPassword）
// ※ 外部設計書 第2.0版 G009 の入出力項目・イベントに合わせている。
// 主なAPI（仮）: A-6 再設定リンクの検証（verifyResetToken。開いたとき）、A-7 パスワード再設定（resetPassword）。api/auth.js
// 置き場所: src/features/auth/pages/StudentResetPassword.jsx（App.jsx: /reset-password?token=）
// 11/28: 「試運転用」（入力に関係なく G010 へ進む）をやめて、リンクの検証・入力チェック・送信をつないだ
// 12/1: 見た目を G001 ログイン画面と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       目のアイコンを lucide-react からインラインの svg に変えた。リンクの検証・入力チェック・送信・遷移先は前と同じ。

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import './StudentResetPassword.css'
import AuthLayout from '../../../components/AuthLayout'
import { LockIllust } from '../../../components/AuthIllust'
import { resetPassword, verifyResetToken, linkErrorReason } from '../../../api/auth'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  complete: '/reset-password/complete', // G010 再設定完了
  linkError: '/link-error', // G039 リンクエラー
}

// 新しいパスワードのルール（設計書 G009: 半角英字・数字を含む8〜64文字。使える記号は画面の説明文の !@_#$%&*）
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9!@_#$%&*]{8,64}$/

// 入力欄の左の鍵アイコン（G001 のパスワード欄と同じ）
function KeyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
    </svg>
  )
}

// 目のアイコン（隠しているときは斜線あり。G001・G025 と同じ）
function EyeIcon({ hidden }) {
  return hidden ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  )
}

// パスワード入力欄1つ分（左に鍵、右に目のアイコン。ラベルは読み上げ専用）
function PasswordField({ id, label, placeholder, value, onChange, show, onToggle, hasError }) {
  return (
    <div className="auth-field">
      <label className="auth-sr-only" htmlFor={id}>
        {label}
      </label>
      <div className={`auth-input-group auth-input-group--password ${hasError ? 'has-error' : ''}`}>
        <span className="auth-input-icon">
          <KeyIcon />
        </span>
        <input
          id={id}
          className="auth-input"
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          maxLength={64}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          aria-invalid={hasError ? 'true' : 'false'}
        />
        <button
          type="button"
          className="auth-eye-btn"
          onClick={onToggle}
          aria-label={show ? `${label}を隠す` : `${label}を表示する`}
        >
          <EyeIcon hidden={!show} />
        </button>
      </div>
    </div>
  )
}

export default function StudentResetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // 再設定用URLのトークン
  const token = searchParams.get('token')

  // 入力内容
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // パスワードの表示・非表示
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // エラーメッセージ（設計書の項目4は1つだけ）。errorField = 赤い枠にする欄（'password' / 'confirm' / 'both' / ''）
  const [errorMessage, setErrorMessage] = useState('')
  const [errorField, setErrorField] = useState('')
  // 送信中は、ボタンを押せないようにする
  const [sending, setSending] = useState(false)

  // 開いたとき: 再設定用URLのトークンを検証する（A-6）。無効・期限切れなら G039 へ
  useEffect(() => {
    let ignore = false // 画面を離れたあとに届いた結果は使わない
    verifyResetToken(token).catch((err) => {
      // リンクが使えない理由（無効・使用済み・期限切れ）をリンクエラー画面に渡す。通信の失敗などは「無効」として出す（仮）
      if (!ignore) navigate(ROUTES.linkError, { replace: true, state: { reason: linkErrorReason(err) ?? 'invalid' } })
    })
    return () => {
      ignore = true
    }
  }, [token, navigate])

  // エラーを出す（文と、赤い枠にする欄）
  const showError = (message, field) => {
    setErrorMessage(message)
    setErrorField(field)
  }

  // 入力したとき：エラー表示を消す
  const clearError = () => {
    setErrorMessage('')
    setErrorField('')
  }

  // イベント1: パスワードを変更する → G010
  const changeButton = async (e) => {
    e.preventDefault()
    if (sending) return

    // 未入力チェック
    if (!password || !confirmPassword) {
      showError('パスワードを入力してください。', !password && !confirmPassword ? 'both' : !password ? 'password' : 'confirm')
      return
    }

    // パスワードの形式チェック
    // 半角英字・数字をそれぞれ1文字以上含む8〜64文字
    // 使用可能な記号：! @ _ # $ % & *
    if (!PASSWORD_PATTERN.test(password)) {
      showError('パスワードは半角英字・数字を含む8〜64文字で入力してください。', 'password')
      return
    }

    // 確認用パスワードとの一致チェック
    if (password !== confirmPassword) {
      showError('パスワードが一致しません。', 'confirm')
      return
    }

    // 入力内容に問題がなければ、新しいパスワードを登録する（A-7）。
    // 使った再設定用URLを無効にするのは、サーバーの仕事（設計書 G009 イベント1）
    clearError()
    setSending(true)
    try {
      await resetPassword(token, password)
      navigate(ROUTES.complete, { replace: true })
    } catch (err) {
      // 再設定用URLが期限切れ・無効のときは G039 へ（設計書 G009 イベント1）
      // リンクが使えない（無効・使用済み・期限切れ）なら、理由をつけてリンクエラー画面へ（12/17）
      const reason = linkErrorReason(err)
      if (reason) {
        navigate(ROUTES.linkError, { replace: true, state: { reason } })
        return
      }
      // それ以外（通信できなかったなど）は、この画面にエラーを出す（文言は設計書に記載なし。仮）
      showError('パスワードを変更できませんでした。時間をおいて、もう一度お試しください。', '')
      setSending(false)
    }
  }

  return (
    <AuthLayout label="パスワード再設定">
      <div className="auth-icon">
        <LockIllust />
      </div>
      <h1 className="auth-title">パスワード再設定</h1>
      <p className="auth-lead">
        新しいパスワードを設定してください。
        <br />
        <span className="reset-password-rule">半角英字・数字を含む8文字以上<span className="keep-together">（記号 !@_#$%&* の使用可能）</span></span>
      </p>

      <form className="reset-password-form" onSubmit={changeButton} noValidate>
        <PasswordField
          id="reset-password-new"
          label="新しいパスワード"
          placeholder="新しいパスワード"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            clearError()
          }}
          show={showPassword}
          onToggle={() => setShowPassword((prev) => !prev)}
          hasError={errorField === 'password' || errorField === 'both'}
        />
        <PasswordField
          id="reset-password-confirm"
          label="新しいパスワード（確認用）"
          placeholder="新しいパスワード（確認用）"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value)
            clearError()
          }}
          show={showConfirmPassword}
          onToggle={() => setShowConfirmPassword((prev) => !prev)}
          hasError={errorField === 'confirm' || errorField === 'both'}
        />

        {/* エラーメッセージ（設計書 項目4） */}
        {errorMessage && (
          <p className="auth-form-error" role="alert">
            {errorMessage}
          </p>
        )}

        <button type="submit" className="auth-btn-primary" disabled={sending}>
          {sending ? '変更中…' : 'パスワードを変更する'}
        </button>
      </form>
    </AuthLayout>
  )
}
