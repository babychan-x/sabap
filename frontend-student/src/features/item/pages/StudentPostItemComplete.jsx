// G023 投稿完了画面（studentPostItemComplete）
// 主なAPI（仮）: なし（G022 で投稿したあとに表示するだけの画面）
// 置き場所: src/features/item/pages/StudentPostItemComplete.jsx（App.jsx: /post/complete）
// 12/1: 見た目を、ホーム・マイページ・ログイン画面と同じ雰囲気にした（薄めの動く背景＋真ん中の少し透けた白いカード）。
//       文言・遷移先は前と同じ。完了画面なので戻るボタンは出さない。

import { useNavigate } from 'react-router-dom'
import '../../../components/AuthLayout.css' // 見出し・説明文・ボタン・アイコンの共通の見た目（auth-…）を使う
import './StudentPostItemComplete.css'
import ScreenLayout from '../../../components/ScreenLayout'
import SoftBackground from '../../../components/SoftBackground'
import { PostDoneIllust } from '../../../components/AuthIllust'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  home: '/home', // G011 投稿一覧（ホーム）
}

export default function StudentPostItemComplete() {
  const navigate = useNavigate()

  // イベント1: トップに戻る → G011（studentHome）
  const backToTop = () => {
    navigate(ROUTES.home)
  }

  return (
    <ScreenLayout
      className="post-flow-layout"
      title="投稿完了"
      steps={2}
      stepsLabel="投稿の手順"
      background="gray"
      contentClassName="post-complete"
      // 背景のやわらかい色の丸（ホーム・マイページと同じ薄め。12/1）
      overlay={<SoftBackground light />}
    >
      {/* 投稿完了メッセージ（真ん中のカード） */}
      <section className="post-complete-card" aria-label="投稿完了">
        <div className="auth-icon">
          <PostDoneIllust />
        </div>
        <h2 className="auth-title">
          投稿が
          <br />
          完了しました
        </h2>
        <p className="auth-lead post-complete-lead">
          投稿内容はマイページの「投稿一覧」から
          <br />
          いつでも編集・削除が可能です。
        </p>
        <button id="backToTop" type="button" className="auth-btn-primary" onClick={backToTop}>
          トップに戻る
        </button>
      </section>
    </ScreenLayout>
  )
}
