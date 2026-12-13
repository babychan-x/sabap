// G060 投稿一覧 / features/item/pages/AdminPostList.jsx / M-1（仮）
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getPosts } from '../../../api/posts'
import AdminHeader from '../../../components/AdminHeader'
import { ChevronRightIcon, ImageIcon } from '../../../components/AdminIcons'
import { formatFoundLocation } from '../../../utils/location'
import { formatDateTime } from '../../../utils/date'
import './AdminPostList.css'

const ROUTES = {
  home: '/home',
  detail: (id) => `/posts/${encodeURIComponent(id)}`,
}

// クエリの値は仮。タブを指定しないときは仕様どおり「投稿一覧」を表示する。
const TABS = [
  { value: 'visible', label: '投稿一覧' },
  { value: 'hidden', label: '非表示投稿' },
]

function PostCard({ item, onSelect }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <button
      type="button"
      className={`admin-list-card post-list-card${item.isRead ? ' is-muted' : ''}`}
      onClick={onSelect}
    >
      <span className="admin-thumb post-list-thumb" aria-hidden="true">
        {item.postImageUrls?.[0] && !imageFailed
          ? <img src={item.postImageUrls[0]} alt="" onError={() => setImageFailed(true)} />
          : <ImageIcon />}
      </span>
      <span className="admin-list-card-body">
        <span className="admin-visually-hidden">{item.isRead ? '既読' : '未読'}：</span>
        {/* 名前と、未読の印（青い丸。12/11 追加。前は既読のカードを灰色にするだけだった） */}
        <span className="admin-list-card-title-row">
          <span className="admin-list-card-title">{item.itemName}</span>
          {!item.isRead && <span className="admin-unread-dot" aria-hidden="true" />}
        </span>
        <span className="admin-list-card-meta post-list-summary">
          {item.itemCategory} / {formatDateTime(item.foundAt)} / {formatFoundLocation(item)}
        </span>
        <span className="post-list-deadline">
          <span className="post-list-deadline-label">保管期限</span>
          {formatDateTime(item.storageDeadline)} まで
        </span>
      </span>
      <ChevronRightIcon />
    </button>
  )
}

function PostCards({ status, label, onSelect }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let ignore = false
    getPosts(status === 'hidden').then(
      (items) => { if (!ignore) setResult({ items }) },
      () => { if (!ignore) setResult({ error: true }) },
    )
    return () => { ignore = true }
  }, [status])

  if (!result) return <p className="admin-message" role="status">読み込み中…</p>
  if (result.error) return <p className="admin-message error" role="alert">投稿一覧を取得できませんでした。</p>
  if (!result.items.length) {
    return <p className="admin-message">{status === 'hidden' ? '非表示の投稿はありません。' : '表示中の投稿はありません。'}</p>
  }

  return (
    <ul className="admin-grid post-list-grid" aria-label={label}>
      {result.items.map((item) => (
        <li key={item.postId}>
          <PostCard item={item} onSelect={() => onSelect(item.postId)} />
        </li>
      ))}
    </ul>
  )
}

export default function AdminPostList() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentTab = TABS.find(({ value }) => value === searchParams.get('tab')) ?? TABS[0]

  return (
    <div className="admin-page post-list-page">
      {/* イベント1: G048 管理者ホームに戻る。 */}
      <AdminHeader title="投稿一覧" onBack={() => navigate(ROUTES.home)} />
      <main className="admin-main">
        <div className="admin-container">
          <div className="admin-tabs" role="group" aria-label="投稿の表示状態">
            {/* イベント3・4: 一覧の投稿の表示状態を切り替える。 */}
            {TABS.map(({ value, label }) => (
              <button
                type="button"
                key={value}
                className="admin-tab"
                aria-pressed={currentTab.value === value}
                onClick={() => {
                  if (currentTab.value === value) return
                  setSearchParams((previous) => {
                    const next = new URLSearchParams(previous)
                    next.set('tab', value)
                    return next
                  })
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {/* イベント2: 選択した投稿の G061 を開く。 */}
          <PostCards
            key={currentTab.value}
            status={currentTab.value}
            label={currentTab.label}
            onSelect={(id) => navigate(ROUTES.detail(id))}
          />
        </div>
      </main>
    </div>
  )
}
