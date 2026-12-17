import './StudentChangePassword.css'

// G025 パスワード変更画面（studentChangePassword）
// 主なAPI（仮）: A-8 パスワード変更（changePassword。api/auth.js。現在のパスワードの照合と変更）
// 置き場所: src/features/mypage/pages/StudentChangePassword.jsx（App.jsx: /mypage/password）
// 11/28: 送ったふりをやめて、A-8 をつないだ。パスワードの上限を、設計書どおり64文字にした
// 12/1: 見た目を、ログイン画面・新規登録と同じ雰囲気にした（共通部品 AuthLayout：動く背景＋真ん中のカード）。
//       入力チェック・送信・遷移先は前と同じ。

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthLayout from '../../../components/AuthLayout'
import { LockIllust } from '../../../components/AuthIllust'
import { changePassword } from '../../../api/auth'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  mypage: '/mypage', // G024 マイページ
  complete: '/mypage/password/complete', // G026 パスワード変更完了
}

// ---------------------------------------------------------------
// 新しいパスワードのルール（画面の説明文：半角英字・数字を含む8文字以上、使える記号は !@_#$%&*）
// 文字数は設計書 G025 の 8〜64（11/28 に上限 64 を足した）。エラーメッセージの文言は設計書に記載がないため仮。
// ---------------------------------------------------------------
const PASSWORD_PATTERN = /^[A-Za-z0-9!@_#$%&*]{8,64}$/
const HAS_LETTER = /[A-Za-z]/
const HAS_DIGIT = /[0-9]/

// 【確認用・仮】12/1: 画面の確認のため、「現在のパスワード」は何を入れても（空でも）通す。
// 本来の処理（未入力ならエラー）に戻すときは、ここを false にする。
// ※ 入力したパスワードが正しいかの照合（api/auth.js の changePassword のモック）も、いまは何でも通す設定
const SKIP_CURRENT_CHECK = true

function validate(values) {
  const errors = {}
  if (!SKIP_CURRENT_CHECK && !values.current) {
    errors.current = '現在のパスワードを入力してください'
  }
  if (!values.next) {
    errors.next = '新しいパスワードを入力してください'
  } else if (
    !PASSWORD_PATTERN.test(values.next) ||
    !HAS_LETTER.test(values.next) ||
    !HAS_DIGIT.test(values.next)
  ) {
    errors.next = '半角英字・数字を含む8〜64文字で入力してください（使える記号：!@_#$%&*）'
  }
  if (!values.confirm) {
    errors.confirm = '確認用のパスワードを入力してください'
  } else if (values.next && values.confirm !== values.next) {
    errors.confirm = '新しいパスワードが一致しません'
  }
  return errors
}

// 入力欄の左の鍵アイコン（G001 のパスワード欄と同じ）
function KeyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
    </svg>
  )
}

// 目のアイコン（隠しているときは斜線あり）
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

// パスワード入力欄1つ分（ラベル・入力・表示切り替え・エラー）
function PasswordField({ id, label, placeholder, value, onChange, show, onToggle, error, autoComplete }) {
  return (
    <div className="auth-field">
      <label className="change-password-label" htmlFor={id}>
        {label}
      </label>
      <div className={`auth-input-group auth-input-group--password ${error ? 'has-error' : ''}`}>
        <span className="auth-input-icon">
          <KeyIcon />
        </span>
        <input
          id={id}
          className="auth-input"
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          maxLength={64}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className="auth-eye-btn"
          onClick={onToggle}
          aria-label={show ? 'パスワードを隠す' : 'パスワードを表示する'}
        >
          <EyeIcon hidden={!show} />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="auth-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default function StudentChangePassword() {
  const navigate = useNavigate()
  const [values, setValues] = useState({ current: '', next: '', confirm: '' })
  const [show, setShow] = useState({ current: false, next: false, confirm: false })
  const [errors, setErrors] = useState({})
  // 送信中は、ボタンを押せないようにする。formError = 欄に関係ないエラー（通信できなかったなど）
  const [sending, setSending] = useState(false)
  const [formError, setFormError] = useState('')

  // 入力したとき：値を更新して、その欄のエラー表示を消す
  const handleChange = (key) => (e) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  // 目のアイコンを押したとき：パスワードの表示／非表示を切り替える
  const handleToggle = (key) => () => {
    setShow((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // イベント5: 「パスワードを変更する」を押したとき → G026
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (sending) return
    setFormError('')
    const nextErrors = validate(values)
    // イベント6: 入力内容に不備があるときは、エラーを出して、この画面にとどまる
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    setSending(true)
    try {
      await changePassword(values.current, values.next)
      // replace: 完了のあとに「戻る」で、入力済みのこの画面に戻らないようにする
      navigate(ROUTES.complete, { replace: true })
    } catch (err) {
      // 現在のパスワードが違うときは、その欄にエラーを出す（イベント6。文言は仮）
      if (err.message === 'WRONG_PASSWORD') {
        setErrors({ current: '現在のパスワードが正しくありません' })
      } else {
        setFormError('パスワードを変更できませんでした。時間をおいて、もう一度お試しください。')
      }
      setSending(false)
    }
  }

  return (
    <AuthLayout
      label="パスワード変更"
      light
      // 戻る → G024 マイページ
      onBack={() => navigate(ROUTES.mypage)}
      backDisabled={sending}
    >
      <div className="auth-icon">
        <LockIllust />
      </div>
      {/* 画面名は第3.0版の「パスワード変更」（12/02。前は「パスワード再設定」。変更履歴 No.37） */}
      <h1 className="auth-title">パスワード変更</h1>
      <p className="auth-lead change-password-lead">
        新しいパスワードを設定してください。
        <br />
        <span className="change-password-rule">半角英字・数字を含む8文字以上<span className="keep-together">（記号 !@_#$%&* の使用可能）</span></span>
      </p>

      <form className="change-password-form" onSubmit={handleSubmit} noValidate>
        <PasswordField
          id="current-password"
          label="現在のパスワード"
          placeholder="現在のパスワードを入力"
          value={values.current}
          onChange={handleChange('current')}
          show={show.current}
          onToggle={handleToggle('current')}
          error={errors.current}
          autoComplete="current-password"
        />
        <PasswordField
          id="new-password"
          label="新しいパスワード"
          placeholder="新しいパスワードを入力"
          value={values.next}
          onChange={handleChange('next')}
          show={show.next}
          onToggle={handleToggle('next')}
          error={errors.next}
          autoComplete="new-password"
        />
        <PasswordField
          id="confirm-password"
          label="新しいパスワード（確認用）"
          placeholder="もう一度入力してください"
          value={values.confirm}
          onChange={handleChange('confirm')}
          show={show.confirm}
          onToggle={handleToggle('confirm')}
          error={errors.confirm}
          autoComplete="new-password"
        />

        {/* 欄に関係ないエラー（通信できなかったなど） */}
        {formError && (
          <p className="auth-form-error" role="alert">
            {formError}
          </p>
        )}

        <button type="submit" className="auth-btn-primary" disabled={sending}>
          {sending ? '変更中…' : 'パスワードを変更する'}
        </button>
      </form>
    </AuthLayout>
  )
}
