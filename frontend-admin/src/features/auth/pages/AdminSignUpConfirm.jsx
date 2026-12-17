// G046 情報確認画面（adminSignUpConfirm）
// 主なAPI（仮）: H-6 管理者の新規登録（registerAdmin。api/auth.js。「登録する」で実行）
// 置き場所: src/features/auth/pages/AdminSignUpConfirm.jsx（App.jsx: /signup/confirm）
// 見た目: 外部設計書 第3.0版の画像 G046（レイアウトの参考）。カード・一覧・ボタンは管理者用の共通 CSS
// 12/05 作成（ユーザーとClaude）
//
// G045 から router の state で { token, email, adminName, password } を受け取る（G045 の先頭の説明を参照）。

import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import ProgressSteps from '../../../components/ProgressSteps'
import { registerAdmin, linkErrorReason } from '../../../api/auth'
import './AdminSignUpConfirm.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  form: (token) => `/signup?token=${encodeURIComponent(token)}`, // G045 情報登録
  complete: '/signup/complete', // G047 新規登録完了
  linkError: '/link-error', // G065 リンクエラー（※ 12/05 時点では、まだ仮の画面）
  login: '/login', // G040 ログイン（入力内容が無いときに戻す先。仮）
}

export default function AdminSignUpConfirm() {
  const navigate = useNavigate()
  const { state: data } = useLocation()
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)

  // URL を直接開いたなど、G045 の入力内容が無いときは、ログイン画面へ戻す
  //   （G045 は招待メールのリンク（token 付き）からしか開けないので、G040 にした。学生用 G005 と同じ。仮）
  if (!data) {
    return <Navigate to={ROUTES.login} replace />
  }

  // イベント1: 戻る → G045。入力した内容を保持したまま戻る（state を返す）
  //   replace: G045 の「確認画面へ」→ G046 → 戻る、を繰り返しても、履歴が増えないようにする
  const backToRegister = () => {
    navigate(ROUTES.form(data.token), { state: data, replace: true })
  }

  // イベント2: 登録する → G047
  //   氏名・メールアドレス・パスワードを管理者として登録し、使った招待用URLを無効にする（ここまでサーバーの仕事）
  async function handleRegister() {
    if (sending) return
    setFormError('')
    setSending(true)
    try {
      await registerAdmin({ token: data.token, adminName: data.adminName, password: data.password })
      // replace: 完了のあとに「戻る」で、パスワード入りのこの画面に戻らないようにする
      navigate(ROUTES.complete, { replace: true })
    } catch (err) {
      // 招待用URLが期限切れ・無効の場合は G065 へ（設計書 イベント2）
      // リンクが使えない（無効・使用済み・期限切れ）なら、理由をつけてリンクエラー画面へ（12/17）
      const reason = linkErrorReason(err)
      if (reason) {
        navigate(ROUTES.linkError, { replace: true, state: { reason } })
        return
      }
      setFormError('登録できませんでした。時間をおいて、もう一度お試しください。')
      setSending(false)
    }
  }

  return (
    <div className="admin-page">
      {/* 項目1: 戻る。画面名は画像（G046）のヘッダーの「新規登録内容の確認」 */}
      <AdminHeader title="新規登録内容の確認" onBack={backToRegister} backDisabled={sending} />

      <main className="admin-main">
        <div className="admin-container-narrow">
          {/* 項目2: 進行状況（「確認」を強調） */}
          <div className="admin-steps">
            <ProgressSteps current={1} label="登録の手順" />
          </div>

          <section className="admin-card admin-form-card">
            <dl className="admin-detail-list signup-confirm-list">
              {/* 項目3: メールアドレス（招待メールの宛先） */}
              <div className="admin-detail-row">
                <dt>メールアドレス</dt>
                <dd>{data.email}</dd>
              </div>
              {/* 項目4: 氏名（G045 で入力した内容） */}
              <div className="admin-detail-row">
                <dt>氏名</dt>
                <dd>{data.adminName}</dd>
              </div>
              {/* 項目5: パスワード（伏せ字。文字数だけ ● を並べる。学生用 G005 と同じ） */}
              <div className="admin-detail-row">
                <dt>パスワード</dt>
                <dd aria-label="パスワード（伏せ字）">{'●'.repeat(data.password.length)}</dd>
              </div>
            </dl>
          </section>

          {formError && (
            <p className="admin-error-summary signup-confirm-error" role="alert">
              {formError}
            </p>
          )}

          {/* 項目6: 登録する（イベント2） */}
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-large admin-btn-block signup-confirm-submit"
            onClick={handleRegister}
            disabled={sending}
          >
            {sending ? '登録中…' : '登録する'}
          </button>
        </div>
      </main>
    </div>
  )
}
