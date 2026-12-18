import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { verifySignUpToken, linkErrorReason } from '../../../api/auth'
import './StudentSignUpForm.css'
import ScreenLayout from '../../../components/ScreenLayout'
import UserAvatar from '../../../components/UserAvatar'
import EyeIcon from '../../../components/EyeIcon'
import { AVATAR_COLORS, AVATAR_SHAPES, fromIconNumber, toIconNumber } from '../../../utils/avatar'

// アイコンの選び方（12/1 に作り直した。仮）。
// 外部設計書には「複数のアイコン画像から1つを選択」とあるだけで、画像と個数は未定。
// 人型のアイコン（共通部品 UserAvatar）の「形（髪型）4種類」と「色6種類」を選び、組み合わせを1つの番号（1〜24）にして保存する。
// 前は、色の付いた丸に「1〜6」の数字を書いたものだった。

// G004 情報登録画面（studentSignUpForm）
// 外部設計書 第2.0版 G004 に対応。メールのリンク（?token=...）から開く画面。
export default function StudentSignUpForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // G005 から「戻る」で来たとき、入力内容が location.state に入っている（なければ空）
  const { state } = useLocation()
  const token = searchParams.get('token') ?? ''
  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState(state?.nickname ?? '')
  const [password, setPassword] = useState(state?.password ?? '')
  const [passwordConfirm, setPasswordConfirm] = useState(state?.password ?? '')
  // パスワードを見えるようにするか（右の目のアイコンで切り替える。12/18 追加。G009・G025 と同じ）
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false)
  // アイコンの形と色（G005 から戻ってきたときは、選んでいた組み合わせ。最初は 形0・色0 を選んだ状態にする）
  const [avatar, setAvatar] = useState(() => fromIconNumber(state?.icon?.iconNumber))
  const [errorMessage, setErrorMessage] = useState('')
  const [checking, setChecking] = useState(true)

  // イベント2: 画面を開いた時点でリンクの有効性を確認。無効なら G039（studentLinkError）へ
  useEffect(() => {
    verifySignUpToken(token)
      .then((result) => {
        setEmail(result.email)
        setChecking(false)
      })
      .catch((err) => navigate('/link-error', { replace: true, state: { reason: linkErrorReason(err) ?? 'invalid' } }))
  }, [token, navigate])

  // 入力チェック（サーバー側でも同じチェックをする）
  function validate() {
    if (nickname.trim() === '') return 'ニックネームを入力してください。'
    if (nickname.length > 20) return 'ニックネームは20文字以下で入力してください。'
    if (password === '') return 'パスワードを入力してください。'
    if (password.length < 8 || password.length > 64) {
      return 'パスワードは8〜64文字で入力してください。'
    }
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return 'パスワードは半角英字と数字を含めてください。'
    }
    if (passwordConfirm === '') return '確認用パスワードを入力してください。'
    if (password !== passwordConfirm) return 'パスワードが一致しません。'
    return ''
  }

  // イベント1: 登録する → G005（studentSignUpConfirm）
  function handleSubmit(e) {
    e.preventDefault()
    const message = validate()
    if (message) {
      setErrorMessage(message)
      return
    }
    // 入力内容を、次の画面（G005）へ渡す。URLには載せない（パスワードが含まれるため）
    navigate('/signup/confirm', {
      state: {
        token,
        email,
        nickname: nickname.trim(),
        password,
        icon: { iconNumber: toIconNumber(avatar.shape, avatar.color) },
      },
    })
  }

  if (checking) {
    return (
      <main className="page">
        <p className="signup-form__checking">リンクを確認しています…</p>
      </main>
    )
  }

  return (
    <ScreenLayout softBackground
      // 画面名は、ほかの画面と同じく左上のヘッダーに出す（12/1。前は本文の真ん中に大きな青い見出しだった）
      title="情報登録"
      steps={0}
      stepsLabel="登録の手順"
      contentClassName="page signup-form-page"
    >

      <form onSubmit={handleSubmit} noValidate>
        <label className="form-label" htmlFor="nickname">
          ニックネーム
        </label>
        <input
          id="nickname"
          className="form-input"
          type="text"
          maxLength={20}
          placeholder="他の利用者に表示される名前"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
        />

        <label className="form-label" htmlFor="password">
          パスワード
        </label>
        <div className="signup-form__password">
          <input
            id="password"
            className="form-input"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            maxLength={64}
            placeholder="半角英字・数字を含む8文字以上"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className="signup-form__eye-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'パスワードを隠す' : 'パスワードを表示する'}
          >
            <EyeIcon hidden={!showPassword} />
          </button>
        </div>

        <label className="form-label" htmlFor="passwordConfirm">
          パスワード（確認用）
        </label>
        <div className="signup-form__password">
          <input
            id="passwordConfirm"
            className="form-input"
            type={showPasswordConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            maxLength={64}
            placeholder="もう一度入力"
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
          />
          <button
            type="button"
            className="signup-form__eye-btn"
            onClick={() => setShowPasswordConfirm((prev) => !prev)}
            aria-label={showPasswordConfirm ? 'パスワード（確認用）を隠す' : 'パスワード（確認用）を表示する'}
          >
            <EyeIcon hidden={!showPasswordConfirm} />
          </button>
        </div>

        <fieldset className="signup-form__icons">
          <legend className="form-label">アイコン</legend>

          {/* 選んだアイコンを大きく見せる */}
          <div className="signup-form__avatar-preview">
            <UserAvatar shape={avatar.shape} color={avatar.color} size={88} />
          </div>

          {/* 形（髪型）を選ぶ。いま選んでいる色で見せる */}
          <p className="signup-form__avatar-heading" id="avatar-shape-label">形</p>
          <div className="signup-form__shape-list" role="radiogroup" aria-labelledby="avatar-shape-label">
            {AVATAR_SHAPES.map((s, index) => (
              <label key={s.key} className="signup-form__shape">
                <input
                  type="radio"
                  name="avatar-shape"
                  checked={avatar.shape === index}
                  onChange={() => setAvatar((prev) => ({ ...prev, shape: index }))}
                  aria-label={s.label}
                />
                <UserAvatar shape={index} color={avatar.color} size={52} className="signup-form__shape-image" />
              </label>
            ))}
          </div>

          {/* 色を選ぶ */}
          <p className="signup-form__avatar-heading" id="avatar-color-label">色</p>
          <div className="signup-form__color-list" role="radiogroup" aria-labelledby="avatar-color-label">
            {AVATAR_COLORS.map((c, index) => (
              <label key={c.key} className="signup-form__color">
                <input
                  type="radio"
                  name="avatar-color"
                  checked={avatar.color === index}
                  onChange={() => setAvatar((prev) => ({ ...prev, color: index }))}
                  aria-label={c.label}
                />
                <span className="signup-form__color-dot" style={{ background: c.fg, boxShadow: `inset 0 0 0 4px ${c.bg}` }} />
              </label>
            ))}
          </div>
        </fieldset>

        {errorMessage && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}

        <button type="submit" className="btn btn--primary signup-form__submit">
          登録する
        </button>
      </form>
    </ScreenLayout>
  )
}
