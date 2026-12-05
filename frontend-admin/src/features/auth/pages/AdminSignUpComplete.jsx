// G047 新規登録完了画面（adminSignUpComplete）
// 主なAPI: なし（G046 で登録したあとに表示するだけの画面）
// 置き場所: src/features/auth/pages/AdminSignUpComplete.jsx（App.jsx: /signup/complete）
// 見た目: 外部設計書 第3.0版の画像 G047（レイアウトの参考）。完了画面の形は、共通の admin-complete（G042・G044 と同じ）
// 12/05 作成（ユーザーとClaude）

import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import ProgressSteps from '../../../components/ProgressSteps'
import { CheckIcon } from '../../../components/AdminIcons'
import './AdminSignUpComplete.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  login: '/login', // G040 ログイン
}

export default function AdminSignUpComplete() {
  const navigate = useNavigate()

  return (
    <div className="admin-page">
      {/* 画面名: 画像（G047）のヘッダーは「新規登録内容の確認」（G046 と同じ）だが、完了画面なので「新規登録完了」にした（仮）。
          完了画面なので、戻るボタンは出さない */}
      <AdminHeader title="新規登録完了" />

      <main className="admin-main">
        <div className="admin-container-narrow">
          {/* 項目1: 進行状況（「完了」を強調） */}
          <div className="admin-steps">
            <ProgressSteps current={2} label="登録の手順" />
          </div>

          {/* 見出しは画像 G047 から。説明文は画像に無いので、ログインの案内を足した（仮） */}
          <div className="admin-complete signup-complete">
            <div className="admin-complete-icon">
              <CheckIcon />
            </div>
            <h2 className="admin-complete-heading">
              新規登録が
              <br />
              完了しました
            </h2>
            <p className="admin-complete-text">登録したメールアドレスとパスワードで、ログインしてください。</p>

            {/* 項目2: ログイン画面に戻る（イベント1 → G040） */}
            <button type="button" className="admin-btn admin-btn-primary admin-btn-large admin-btn-block" onClick={() => navigate(ROUTES.login)}>
              ログイン画面に戻る
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
