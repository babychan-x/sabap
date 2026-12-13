// G049 申請一覧画面（adminApplyList）
// 主なAPI（仮）: I-1 受け取り申請のある落とし物の一覧（getApplicationItems。api/applications.js）
// 置き場所: src/features/application/pages/AdminApplyList.jsx（App.jsx: /applications）
// 見た目: 外部設計書 第3.0版の画像 G049（2列のカード）。カード・写真・グリッドは管理者用の共通 CSS
// 12/05 作成（ユーザーとClaude）

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminHeader from '../../../components/AdminHeader'
import { getApplicationItems } from '../../../api/applications'
import { daysUntil, formatDateTime } from '../../../utils/date'
import { formatFoundLocation } from '../../../utils/location'
import './AdminApplyList.css'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  home: '/home', // G048 管理者ホーム
  detail: (postId) => `/applications/${postId}`, // G050 申請詳細
}

// 保管期限が近いとき（30日以内）に強調する（学生用 G011・G017 と同じ考え方。G049 の原文には強調の記載なし・仮）
const DEADLINE_WARNING_DAYS = 30

// 落とし物の写真（写真がないとき・読み込めないときは、灰色の枠に画像アイコン）
function Thumbnail({ src, alt }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="admin-thumb apply-list-thumb">
      {src && !failed ? (
        <img src={src} alt={alt} onError={() => setFailed(true)} />
      ) : (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
      )}
    </div>
  )
}

export default function AdminApplyList() {
  const navigate = useNavigate()
  // 取得した一覧。loading = 読み込み中、error = 読み込めなかったときの文
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false // 画面を離れたあとに届いた結果は使わない
    getApplicationItems()
      .then((list) => {
        if (!ignore) setItems(list)
      })
      .catch(() => {
        if (!ignore) setError('読み込めませんでした。時間をおいて、もう一度お試しください。')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  return (
    <div className="admin-page">
      {/* 項目1: 戻る（イベント1 → G048）。画面名は画像（G049）のヘッダーの「受け取り申請一覧」 */}
      <AdminHeader title="受け取り申請一覧" onBack={() => navigate(ROUTES.home)} />

      <main className="admin-main">
        <div className="admin-container">
          {loading && <p className="admin-message">読み込み中…</p>}

          {!loading && error && (
            <p className="admin-message error" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && items.length === 0 && (
            // 文言は設計書に記載なし（仮）
            <p className="admin-message">受け取り申請のある落とし物は、まだありません。</p>
          )}

          {/* 項目2: 落とし物一覧（受け取り申請のある落とし物を、カードで2列に並べる） */}
          {!loading && !error && items.length > 0 && (
            <ul className="admin-grid apply-list">
              {items.map((item) => {
                const days = daysUntil(item.storageDeadline)
                const deadlineSoon = days !== null && days <= DEADLINE_WARNING_DAYS
                return (
                  <li key={item.postId}>
                    {/* 項目3: 落とし物カード（イベント2 → G050） */}
                    <button type="button" className="admin-list-card apply-list-card" onClick={() => navigate(ROUTES.detail(item.postId))}>
                      <Thumbnail src={item.postImageUrls[0]} alt={item.itemName} />

                      <div className="admin-list-card-body">
                        <p className="admin-list-card-title">{item.itemName}</p>
                        {/* カテゴリー / 拾得日時 / 拾得場所（画像 G049 の並び） */}
                        <p className="admin-list-card-meta">
                          {item.itemCategory} / {formatDateTime(item.foundAt)} / {formatFoundLocation(item)}
                        </p>
                        <p className={`apply-list-deadline ${deadlineSoon ? 'soon' : ''}`}>
                          <span className="apply-list-deadline-label">保管期限</span>
                          {formatDateTime(item.storageDeadline)} まで
                        </p>
                      </div>

                      {/* 申請件数: 複数のときだけ「2件」のように出す（設計書 項番3） */}
                      {item.applicationCount > 1 && <span className="apply-list-count">{item.applicationCount}件</span>}
                      <svg className="admin-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="9 6 15 12 9 18"></polyline>
                      </svg>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}
