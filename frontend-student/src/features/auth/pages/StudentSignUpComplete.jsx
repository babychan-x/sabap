import './StudentSignUpComplete.css'

import { useNavigate } from 'react-router-dom'
import ScreenLayout from '../../../components/ScreenLayout'

export default function StudentSignUpComplete() {
  const navigate = useNavigate()

  // ログイン画面（G001）へ遷移
  const backToLogin = () => {
    navigate('/login')
  }

  return (
    <ScreenLayout softBackground
      // 画面名は、ほかの画面と同じく左上のヘッダーに出す（12/1。前は本文の中に見出しがあった）
      title="新規登録完了"
      steps={2}
      stepsLabel="登録の手順"
      contentClassName="page signup-complete"
    >


      {/* 登録完了メッセージ */}
      <div className="signup-complete__message">
        <h2>
          新規登録が<br />
          完了しました
        </h2>
        <p>
          新規登録が正常に完了しました。<br />
          今後システムをご利用いただけます。
        </p>
      </div>

      {/* ログイン画面へ戻る */}
      <div className="signup-complete__footer">
        <button
          type="button"
          className="btn btn--primary"
          onClick={backToLogin}
        >
          ログイン画面に戻る
        </button>
      </div>
    </ScreenLayout>
  )
}
