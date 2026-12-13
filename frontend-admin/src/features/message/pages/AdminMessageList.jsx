// G051 メッセージ一覧 / features/message/pages/AdminMessageList.jsx / J-1（仮）
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMessages } from '../../../api/messages'
import AdminHeader from '../../../components/AdminHeader'
import { ChevronRightIcon } from '../../../components/AdminIcons'
import './AdminMessageList.css'

const ROUTES = {
  home: '/home',
  detail: (id) => `/messages/${encodeURIComponent(id)}`,
}

const sentAtFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function MessageCard({ message, onSelect }) {
  const [iconFailed, setIconFailed] = useState(false)

  return (
    <button
      type="button"
      className={`admin-list-card message-list-card${message.isRead ? ' is-muted' : ''}`}
      onClick={onSelect}
    >
      <span className="admin-thumb message-list-avatar" aria-hidden="true">
        {message.iconUrl && !iconFailed
          ? <img src={message.iconUrl} alt="" onError={() => setIconFailed(true)} />
          : <span className="message-list-avatar-placeholder" />}
      </span>
      <span className="admin-list-card-body">
        <span className="admin-visually-hidden">{message.isRead ? '既読' : '未読'}：</span>
        {/* ニックネームと、未読の印（青い丸。12/11 追加） */}
        <span className="admin-list-card-title-row">
          <span className="admin-list-card-title">{message.senderNickname}</span>
          {!message.isRead && <span className="admin-unread-dot" aria-hidden="true" />}
        </span>
        <span className="message-list-preview">{message.messageBody}</span>
        <time className="admin-list-card-meta" dateTime={message.sentAt}>{sentAtFormatter.format(new Date(message.sentAt))}</time>
      </span>
      <ChevronRightIcon />
    </button>
  )
}

export default function AdminMessageList() {
  const navigate = useNavigate()
  const [result, setResult] = useState(null)

  useEffect(() => {
    let ignore = false
    getMessages().then(
      (messages) => { if (!ignore) setResult({ messages }) },
      () => { if (!ignore) setResult({ error: true }) },
    )
    return () => { ignore = true }
  }, [])

  const messages = result?.messages

  return (
    <div className="admin-page message-list-page">
      {/* イベント1: G048 管理者ホームへ戻る。 */}
      <AdminHeader title="感謝メッセージ一覧" onBack={() => navigate(ROUTES.home)} />
      <main className="admin-main">
        <div className="admin-container">
          {!result && <p className="admin-message" role="status">読み込み中…</p>}
          {result?.error && <p className="admin-message error" role="alert">感謝メッセージを取得できませんでした。</p>}
          {messages?.length === 0 && <p className="admin-message">感謝メッセージはまだありません。</p>}
          {messages?.length > 0 && (
            <ul className="admin-grid message-list-grid" aria-label="感謝メッセージ">
              {messages.map((message) => (
                <li key={message.messageId}>
                  {/* イベント2: 選択したメッセージの G052 を開く。 */}
                  <MessageCard message={message} onSelect={() => navigate(ROUTES.detail(message.messageId))} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}
