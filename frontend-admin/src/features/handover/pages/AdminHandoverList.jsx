// G053 受け渡し一覧 / features/handover/pages/AdminHandoverList.jsx / K-1（仮）
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getHandovers } from '../../../api/handovers'
import AdminHeader from '../../../components/AdminHeader'
import { ChevronRightIcon, ImageIcon } from '../../../components/AdminIcons'
import { formatFoundLocation } from '../../../utils/location'
import { formatDateTime } from '../../../utils/date'
import './AdminHandoverList.css'

const ROUTES = {
  home: '/home',
  detail: (id) => `/handovers/${encodeURIComponent(id)}`,
}

// クエリの値は仮。タブを指定しないときは仕様どおり「受け渡し前」を表示する。
const TABS = [
  { value: 'before', label: '受け渡し前' },
  { value: 'done', label: '受け渡し済み' },
]

function HandoverCard({ item, onSelect }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <button
      type="button"
      className={`admin-list-card handover-list-card${item.isRead ? ' is-muted' : ''}`}
      onClick={onSelect}
    >
      <span className="admin-thumb handover-list-thumb" aria-hidden="true">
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
        <span className="admin-list-card-meta handover-list-summary">
          {item.itemCategory} / {formatDateTime(item.foundAt)} / {formatFoundLocation(item)}
        </span>
        <span className="handover-list-deadline">
          <span className="handover-list-deadline-label">保管期限</span>
          {formatDateTime(item.storageDeadline)} まで
        </span>
      </span>
      <ChevronRightIcon />
    </button>
  )
}

function HandoverCards({ status, label, onSelect }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let ignore = false
    getHandovers(status).then(
      (items) => { if (!ignore) setResult({ items }) },
      () => { if (!ignore) setResult({ error: true }) },
    )
    return () => { ignore = true }
  }, [status])

  if (!result) return <p className="admin-message" role="status">読み込み中…</p>
  if (result.error) return <p className="admin-message error" role="alert">受け渡し物一覧を取得できませんでした。</p>
  if (!result.items.length) return <p className="admin-message">{label}の落とし物はありません。</p>

  return (
    <ul className="admin-grid handover-list-grid" aria-label={`${label}の落とし物`}>
      {result.items.map((item) => (
        <li key={item.handoverId}>
          <HandoverCard item={item} onSelect={() => onSelect(item.handoverId)} />
        </li>
      ))}
    </ul>
  )
}

export default function AdminHandoverList() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentTab = TABS.find(({ value }) => value === searchParams.get('tab')) ?? TABS[0]

  return (
    <div className="admin-page handover-list-page">
      {/* イベント1: G048 管理者ホームに戻る。 */}
      <AdminHeader title="受け渡し物一覧" onBack={() => navigate(ROUTES.home)} />
      <main className="admin-main">
        <div className="admin-container">
          <div className="admin-tabs" role="group" aria-label="受け渡し状況">
            {/* イベント3・4: 一覧の受け渡し状況を切り替える。 */}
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
          {/* イベント2: 選択した落とし物の G054 を開く。 */}
          <HandoverCards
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
