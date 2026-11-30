import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
// 【確認用・仮】本来の処理に戻すときは、下の行のコメントを外す
// import { loginStudent } from '../../../api/auth'
import './StudentLogin.css'

// G001 ログイン画面（studentLogin）
// 外部設計書 第2.0版 G001 の入出力項目・イベントに対応。
export default function StudentLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // パスワードを表示するか（目のアイコンで切り替え。G025 と同じ動き）
  const [showPassword, setShowPassword] = useState(false)
  // 【確認用・仮】本来の処理に戻すときは、下の2行を消して、その下の2行のコメントを外す
  const [errorMessage] = useState('')
  const [loading] = useState(false)
  // const [errorMessage, setErrorMessage] = useState('')
  // const [loading, setLoading] = useState(false)

  // 【確認用・仮】画面の確認のため、今は何を入力しても（空でも）G011 へ進む。
  // 本来の処理に戻すときは、この handleSubmit を消して、下のコメントアウト（validate と handleSubmit）を外す。
  function handleSubmit(e) {
    e.preventDefault()
    navigate('/home')
  }

  /* ---------- 本来の処理（ここから） ----------

  // 入力チェック。問題があればエラー文を返し、なければ空文字を返す。
  // （サーバー側でも同じチェックをする。ここは使いやすさのため）
  function validate() {
    if (email.trim() === '') return 'メールアドレスを入力してください。'
    if (email.length > 254) return 'メールアドレスは254文字以下で入力してください。'
    if (password === '') return 'パスワードを入力してください。'
    if (password.length < 8 || password.length > 64) {
      return 'パスワードは8〜64文字で入力してください。'
    }
    return ''
  }

  // イベント1: ログイン → G011（studentHome）
  async function handleSubmit(e) {
    e.preventDefault()
    const message = validate()
    if (message) {
      setErrorMessage(message)
      return
    }

    setLoading(true)
    setErrorMessage('')
    try {
      await loginStudent(email.trim(), password)
      navigate('/home')
    } catch {
      // メールとパスワードのどちらが誤りかは区別しない（G001の仕様）
      setErrorMessage('メールアドレスまたはパスワードが違います。')
    } finally {
      setLoading(false)
    }
  }

  ---------- 本来の処理（ここまで） ---------- */

  return (
    <div className="login-page-wrapper">
      <main className="page login-container">
        {/* 背景のやわらかい色のかたまり（ゆっくり動く飾り。要らなければこの div ごと消す） */}
        <div className="login__bg" aria-hidden="true">
          <span className="login__blob login__blob--blue" />
          <span className="login__blob login__blob--pink" />
          <span className="login__blob login__blob--yellow" />
        </div>

        <section className="login-card" aria-label="ログイン">
          <header className="login__header">
            {/* フォルダ＋虫眼鏡アイコン */}
            <div className="login__logo" aria-hidden="true">
              <svg
                width="200"
                height="200"
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* フォルダ後ろ */}
                <path
                  d="M10 18C10 15.7909 11.7909 14 14 14H25L29 19H50C52.2091 19 54 20.7909 54 23V26H10V18Z"
                  fill="#4990d6"
                />
                {/* フォルダ前（斜め風） */}
                <path
                  d="M8 25C8 23.3431 9.34315 22 11 22H53C54.6569 22 56 23.3431 56 25L52 44C51.6 45.7 50.1 47 48.3 47H12C10.3431 47 9 45.6569 9 44L8 25Z"
                  fill="#5299e0"
                />
                {/* 虫眼鏡の白い縁取り */}
                <circle
                  cx="42"
                  cy="41"
                  r="11.5"
                  fill="#ffffff"
                />
                {/* 虫眼鏡の枠 */}
                <circle
                  cx="42"
                  cy="41"
                  r="8.5"
                  stroke="#4990d6"
                  strokeWidth="3.2"
                  fill="#eef6ff"
                />
                {/* 虫眼鏡の持ち手 */}
                <path
                  d="M35.5 47.5L28.5 54.5"
                  stroke="#4990d6"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <h1 className="login__title">
              TDU落とし物
              <br />
              投稿システム
            </h1>
            <p className="login__lead">落とし物の投稿・検索ができます</p>
          </header>

          <form className="login__form" onSubmit={handleSubmit} noValidate>
            {/* メールアドレス入力欄（左に人型アイコン） */}
            <label className="sr-only" htmlFor="email">
              メールアドレス
            </label>
            <div className="login__input-group">
              <span className="login__input-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                </svg>
              </span>
              <input
                id="email"
                className="form-input login__input"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="メールアドレス"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {/* パスワード入力欄（左に鍵アイコン、右に表示切り替えの目のアイコン） */}
            <label className="sr-only" htmlFor="password">
              パスワード
            </label>
            <div className="login__input-group login__input-group--password">
              <span className="login__input-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
                </svg>
              </span>
              <input
                id="password"
                className="form-input login__input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={64}
                placeholder="パスワード"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="login__eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'パスワードを隠す' : 'パスワードを表示する'}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                )}
              </button>
            </div>

            {errorMessage && (
              <p className="form-error login__error" role="alert">
                {errorMessage}
              </p>
            )}

            {/* イベント1: ログイン → G011 */}
            <button
              type="submit"
              className="btn btn--primary login__submit"
              disabled={loading}
            >
              {loading ? 'ログイン中…' : 'ログイン'}
            </button>

            {/* イベント2: 新規登録 → G002（studentSignUp） */}
            <button
              type="button"
              className="btn btn--secondary login__signup"
              onClick={() => navigate('/signup')}
            >
              新規登録
            </button>

            {/* イベント3: パスワードを忘れた方 → G007 */}
            <button
              type="button"
              className="btn btn--link login__reset"
              onClick={() => navigate('/reset-password/request')}
            >
              パスワードを忘れた方はこちら
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}