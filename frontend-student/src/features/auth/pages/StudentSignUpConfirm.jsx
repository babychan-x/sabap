import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { registerStudent, linkErrorReason } from '../../../api/auth'
import './StudentSignUpConfirm.css'
import ScreenLayout from '../../../components/ScreenLayout'
import UserAvatar from '../../../components/UserAvatar'

// G005 情報確認画面（studentSignUpConfirm）
// 外部設計書 第3.0版 G005 に対応。表示するだけ。確定ボタンでAPIを呼ぶ。
// 12/02: 第3.0版に合わせて、学籍番号の行をなくした（変更履歴 No.44「学籍番号を取得しない」）。
//   表示するのは、ニックネーム・メールアドレス（G002 で入力した送信先）・パスワード（伏せ字）・アイコン（原文 項番3〜6）。
//   メールアドレスは、G004 が招待リンクの検証（verifySignUpToken）で受け取ったもの（= G002 で入力した送信先、という理解。要確認）。
export default function StudentSignUpConfirm() {
  const navigate = useNavigate()
  // G004 から渡された入力内容（token, email, nickname, password, icon）
  const { state: data } = useLocation()
  const [errorMessage, setErrorMessage] = useState('')
  const [loading, setLoading] = useState(false)

  // URLを直接開いたなど、入力内容が無いときは、最初の画面へ戻す
  if (!data) {
    return <Navigate to="/login" replace />
  }

  // イベント2: 登録する → G006（studentSignUpComplete）
  async function handleRegister() {
    setLoading(true)
    setErrorMessage('')
    try {
      await registerStudent({
        token: data.token,
        nickname: data.nickname,
        password: data.password,
        icon: data.icon.iconNumber, // アイコンの番号（形と色の組み合わせ。1〜24。12/1）
      })
      // replace: 履歴のこの画面を置き換える（戻るボタンでパスワード入りの画面に戻らないため）
      navigate('/signup/complete', { replace: true })
    } catch (err) {
      // リンクが使えない（無効・使用済み・期限切れ）なら、理由をつけてリンクエラー画面へ（12/17）
      const reason = linkErrorReason(err)
      if (reason) {
        // 設計書: 期限切れ・無効ならリンクエラー画面へ
        navigate('/link-error', { replace: true, state: { reason } })
      } else {
        setErrorMessage('登録できませんでした。時間を空けて再度お試しください。')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScreenLayout softBackground
      // 画面名は、ほかの画面と同じく左上のヘッダーに出す（12/1。前は本文の真ん中に大きな青い見出しだった）
      title="入力内容の確認"
      steps={1}
      stepsLabel="登録の手順"
      contentClassName="page signup-confirm-page"
    >

      <dl className="signup-confirm__list">
        <div className="signup-confirm__row">
          <dt>ニックネーム</dt>
          <dd>{data.nickname}</dd>
        </div>
        <div className="signup-confirm__row">
          <dt>メールアドレス</dt>
          <dd>{data.email}</dd>
        </div>
        <div className="signup-confirm__row">
          <dt>パスワード</dt>
          <dd>{'●'.repeat(data.password.length)}</dd>
        </div>
        <div className="signup-confirm__row">
          <dt>アイコン</dt>
          <dd>
            {/* G004 で選んだ人型のアイコン（12/1） */}
            <UserAvatar iconNumber={data.icon?.iconNumber} size={56} />
          </dd>
        </div>
      </dl>

      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      <button
        type="button"
        className="btn btn--primary signup-confirm__submit"
        onClick={handleRegister}
        disabled={loading}
      >
        {loading ? '登録中…' : '登録する'}
      </button>

      {/* イベント1: 戻る → G004（studentSignUpForm）。入力内容を state で G004 に返す */}
      <button
        type="button"
        className="btn btn--secondary signup-confirm__back"
        onClick={() =>
          navigate(`/signup/form?token=${encodeURIComponent(data.token)}`, {
            state: data,
          })
        }
        disabled={loading}
      >
        戻る
      </button>
    </ScreenLayout>
  )
}
