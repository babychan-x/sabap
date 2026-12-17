// G031 編集完了画面（studentMyPostEditComplete）
// 主なAPI（仮）: なし（G030 で編集を保存したあとに表示するだけの画面）
// 置き場所: src/features/mypage/pages/StudentMyPostEditComplete.jsx（App.jsx: /mypage/posts/:id/edit/complete）
// 12/1: 見た目を G023（投稿完了）にそろえた（薄めの動く背景＋真ん中の少し透けた白いカード＋チェック付きのイラスト）。
//       文言・遷移先は前と同じ。完了画面なので戻るボタンは出さない。

import { useNavigate } from 'react-router-dom'
import '../../../components/AuthLayout.css' // 見出し・説明文・ボタン・アイコンの共通の見た目（auth-…）を使う
import './StudentMyPostEditComplete.css'
import ScreenLayout from '../../../components/ScreenLayout'
import SoftBackground from '../../../components/SoftBackground'
import { PostDoneIllust } from '../../../components/AuthIllust'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  myPostList: '/mypage/posts', // G027 自分の投稿一覧
}

export default function StudentMyPostEditComplete() {
  const navigate = useNavigate()

  return (
    <ScreenLayout
      className="my-post-edit-complete-layout"
      title="編集完了"
      steps={2}
      stepsLabel="編集の手順"
      background="gray"
      contentClassName="my-post-edit-complete"
      // 背景のやわらかい色の丸（ホーム・マイページと同じ薄め。12/1）
      overlay={<SoftBackground light />}
    >
      {/* メッセージ（文言は設計書に記載なし。旧スライドの文言をもとにした・仮） */}
      <section className="my-post-edit-complete-card" aria-label="編集完了">
        <div className="auth-icon">
          <PostDoneIllust />
        </div>
        <h2 className="auth-title">
          編集が
          <br />
          完了しました
        </h2>
        <p className="auth-lead my-post-edit-complete-lead">
          投稿内容は、マイページの<span className="keep-together">「自分の投稿一覧」</span>から
          <br />
          いつでも編集・削除できます。
        </p>
        <button type="button" className="auth-btn-primary" onClick={() => navigate(ROUTES.myPostList)}>
          自分の投稿一覧に戻る
        </button>
      </section>
    </ScreenLayout>
  )
}
