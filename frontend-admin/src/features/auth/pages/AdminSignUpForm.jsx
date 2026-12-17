// G045 情報登録画面（adminSignUpForm）
// 主なAPI（仮）: H-5 招待リンクの検証（verifyInviteToken。開いたとき・「確認画面へ」のとき）。api/auth.js
// 置き場所: src/features/auth/pages/AdminSignUpForm.jsx（App.jsx: /signup?token=）
// 見た目: 外部設計書 第3.0版の画像 G045（レイアウトの参考）。色・入力欄・ボタンは管理者用の共通 CSS
// 12/05 作成（ユーザーとClaude）
//
// 【G046（情報確認）との受け渡し】
//   「確認画面へ」を押すと、入力内容を router の state に入れて G046 へ移る。
//     state = { token, email（招待メールの宛先。H-5 で受け取る）, adminName（氏名）, password }
//   G046 の「戻る」では、同じ state を G045 に返すので、入力内容が残る（設計書 G046 イベント1）。
//   ※ state はブラウザの履歴に残る（パスワードを含む）。URL には出ない（CLAUDE.md §4）

import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import ProgressSteps from '../../../components/ProgressSteps'
import AdminPasswordField from '../../../components/AdminPasswordField'
import { verifyInviteToken, linkErrorReason } from '../../../api/auth'
import { PASSWORD_RULE_TEXT, validateNewPassword } from '../../../utils/password'
import './AdminSignUpForm.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  confirm: '/signup/confirm', // G046 情報確認
  linkError: '/link-error', // G065 リンクエラー（※ 12/05 時点では、まだ仮の画面）
}

const MAX_NAME = 50 // 設計書: 氏名 1〜50 文字

// 入力チェック（設計書 G045 イベント1: 氏名とパスワードが未入力でないこと、パスワードが設定条件を満たすこと、確認用と一致すること）
// 文言は設計書に記載なし（仮）
function validate(values) {
  const errors = validateNewPassword(values.password, values.passwordConfirm)
  const name = values.adminName.trim()
  if (!name) errors.adminName = '氏名を入力してください。'
  else if (name.length > MAX_NAME) errors.adminName = `氏名は${MAX_NAME}文字以内で入力してください。`
  return errors
}

export default function AdminSignUpForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  // 招待用URL（招待メールのリンク）の ?token=。G046 から戻ったときは、state の token を使う
  const token = searchParams.get('token') ?? location.state?.token ?? ''

  // G046 から「戻る」で来たときは、そのときの入力内容（location.state）を使う
  const previous = location.state
  const [values, setValues] = useState(() => ({
    adminName: previous?.adminName ?? '',
    password: previous?.password ?? '',
    passwordConfirm: previous?.password ?? '',
  }))
  const [show, setShow] = useState({ password: false, passwordConfirm: false })
  // 招待メールの宛先（H-5 で受け取る。G046 で表示する）
  const [email, setEmail] = useState(previous?.email ?? '')
  // errors: 欄ごとのエラー（項目6 エラーメッセージ）。formError: 欄に関係ないエラー（通信できなかったなど）
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [checking, setChecking] = useState(false)

  // 開いたとき: 招待用URLのトークンを検証する（H-5）。無効・期限切れなら G065 へ（CLAUDE.md §4 の型）
  useEffect(() => {
    let ignore = false // 画面を離れたあとに届いた結果は使わない
    verifyInviteToken(token)
      .then((result) => {
        if (!ignore) setEmail(result.email)
      })
      .catch((err) => {
        // リンクが使えない理由（無効・使用済み・期限切れ）をリンクエラー画面に渡す。通信の失敗などは「無効」として出す（仮）
        if (!ignore) navigate(ROUTES.linkError, { replace: true, state: { reason: linkErrorReason(err) ?? 'invalid' } })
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

  // イベント1: 確認画面へ → G046
  async function handleSubmit(e) {
    e.preventDefault()
    if (checking) return
    setFormError('')
    const nextErrors = validate(values)
    // 不備がある場合は、自画面にエラーメッセージを表示する
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    // 招待用URLが期限切れ・無効になっていたら、リンクエラー画面へ（設計書 イベント1）。開いたあとに期限が切れることもあるので、もう一度確かめる
    setChecking(true)
    try {
      const result = await verifyInviteToken(token)
      navigate(ROUTES.confirm, {
        state: { token, email: result.email ?? email, adminName: values.adminName.trim(), password: values.password },
      })
    } catch (err) {
      // リンクが使えない（無効・使用済み・期限切れ）なら、理由をつけてリンクエラー画面へ（12/17）
      const reason = linkErrorReason(err)
      if (reason) {
        navigate(ROUTES.linkError, { replace: true, state: { reason } })
        return
      }
      setFormError('確認できませんでした。時間をおいて、もう一度お試しください。')
      setChecking(false)
    }
  }

  return (
    <div className="admin-page">
      {/* 画面名は画像（G045）のヘッダーの「新規登録」。招待メールのリンクから開く最初の画面なので、戻るボタンは出さない（画像にもない） */}
      <AdminHeader title="新規登録" />

      <main className="admin-main">
        <div className="admin-container-narrow">
          {/* 項目1: 進行状況（「入力」を強調） */}
          <div className="admin-steps">
            <ProgressSteps current={0} label="登録の手順" />
          </div>

          <form className="admin-card admin-form-card" onSubmit={handleSubmit} noValidate>
            {formError && (
              <p className="admin-error-summary" role="alert">
                {formError}
              </p>
            )}

            {/* 項目2: 氏名（必須・1〜50文字） */}
            <div className="admin-field">
              <div className="admin-label-row">
                <span className="admin-badge-required">必須</span>
                <label className="admin-label" htmlFor="adminName">
                  氏名
                </label>
                <span className="admin-counter">
                  {values.adminName.length}/{MAX_NAME}
                </span>
              </div>
              <div className={`admin-input-wrapper ${errors.adminName ? 'has-error' : ''}`}>
                <input
                  id="adminName"
                  type="text"
                  className="admin-input"
                  placeholder="氏名を入力"
                  autoComplete="name"
                  maxLength={MAX_NAME}
                  value={values.adminName}
                  onChange={handleChange('adminName')}
                  aria-invalid={errors.adminName ? 'true' : 'false'}
                  aria-describedby={errors.adminName ? 'adminName-error' : undefined}
                />
              </div>
              {errors.adminName && (
                <p id="adminName-error" className="admin-field-error" role="alert">
                  {errors.adminName}
                </p>
              )}
            </div>

            {/* 項目3: パスワード（ルールの説明はラベルの下。画像 G045 のとおり） */}
            <AdminPasswordField
              id="password"
              label="パスワード"
              placeholder="パスワードを入力"
              help={PASSWORD_RULE_TEXT}
              value={values.password}
              onChange={handleChange('password')}
              show={show.password}
              onToggle={handleToggle('password')}
              error={errors.password}
            />

            {/* 項目4: パスワード（確認用） */}
            <AdminPasswordField
              id="passwordConfirm"
              label="パスワード（確認用）"
              placeholder="もう一度入力してください"
              value={values.passwordConfirm}
              onChange={handleChange('passwordConfirm')}
              show={show.passwordConfirm}
              onToggle={handleToggle('passwordConfirm')}
              error={errors.passwordConfirm}
            />

            {/* 項目5: 確認画面へ（イベント1） */}
            <button type="submit" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" disabled={checking}>
              {checking ? '確認中…' : '確認画面へ'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
