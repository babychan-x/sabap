// G052 メッセージ詳細 / features/message/pages/AdminMessageDetail.jsx / J-2（仮）
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { deleteMessage, getMessageDetail, markMessageAsRead } from '../../../api/messages'
import AdminHeader from '../../../components/AdminHeader'
import { ImageIcon } from '../../../components/AdminIcons'
import AdminMessageHide from '../dialogs/AdminMessageHide'
import AdminMessageHideComplete from '../dialogs/AdminMessageHideComplete'
import { formatFoundLocation } from '../../../utils/location'
import { formatDateTime } from '../../../utils/date'
import { STORAGE_STATUS_LABELS } from '../../../utils/labels'
import './AdminMessageDetail.css'

const ROUTES = { list: '/messages' }
const DELETE_ERRORS = {
  NOT_FOUND: '削除対象のメッセージが見つかりません。',
  DELETE_UNAVAILABLE: '現在、メッセージの削除はモックでのみ利用できます。',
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

function DetailRows({ rows }) {
  return (
    <dl className="admin-detail-list">
      {rows.map(([label, value]) => (
        <div key={label} className="admin-detail-row">
          <dt>{label}</dt>
          <dd className="admin-pre-wrap">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function ItemPhotos({ photos = [], name }) {
  const track = useRef(null)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [failed, setFailed] = useState([])
  const slides = photos.length ? photos : [null]

  // イベント2: スワイプした写真の位置を丸ポチに反映する。
  function handleScroll(event) {
    const { scrollLeft, clientWidth } = event.currentTarget
    if (clientWidth) {
      setPhotoIndex(Math.min(slides.length - 1, Math.max(0, Math.round(scrollLeft / clientWidth))))
    }
  }

  return (
    <div className="admin-photos message-detail-photos">
      <div className="admin-photos-track" ref={track} onScroll={handleScroll}>
        {slides.map((src, index) => (
          <div className="admin-photo" key={index} aria-hidden={index !== photoIndex}>
            {src && !failed.includes(index)
              ? <img src={src} alt={`${name}の写真 ${index + 1}`} draggable={false} onError={() => setFailed((previous) => [...previous, index])} />
              : (
                // 写真がないとき・表示できないときは、画像の絵（12/11。前は文字だけ）
                <>
                  <ImageIcon size={40} />
                  <span className="admin-visually-hidden">{src ? '写真を表示できません' : '写真なし'}</span>
                </>
              )}
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="admin-photo-dots" role="group" aria-label="落とし物の写真を切り替える">
          {photos.map((_, index) => (
            <button
              type="button"
              key={index}
              aria-label={`全${photos.length}枚中${index + 1}枚目`}
              aria-current={index === photoIndex ? 'true' : undefined}
              onClick={() => track.current.scrollTo({ left: index * track.current.clientWidth })}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function MessageCards({ message, onDelete, deleteButton }) {
  const { item } = message
  const [iconFailed, setIconFailed] = useState(false)

  return (
    <div className="message-detail-grid">
      <section className="admin-card message-detail-item">
        <ItemPhotos name={item.itemName} photos={item.postImageUrls} />
        <h2 className="admin-detail-title">{item.itemName}</h2>
        <DetailRows rows={[
          ['カテゴリー', item.itemCategory],
          ['拾得日時', formatDateTime(item.foundAt)],
          ['拾得場所', formatFoundLocation(item)], // 号館・階数・詳細の3つをつなげる（12/13）
          ['保管場所', STORAGE_STATUS_LABELS[item.itemStatus] ?? ''], // （補足欄 storageNote は DB の列が削除されたのでやめた。12/13）
          ['特徴', item.itemDescription?.trim() || '特になし'],
        ]} />
      </section>
      <section className="admin-card message-detail-message">
        <div className="message-detail-content">
          <h2 className="admin-detail-title">感謝メッセージ</h2>
          <div className="message-detail-sender">
            <span className="admin-avatar" aria-hidden="true">
              {message.iconUrl && !iconFailed
                ? <img src={message.iconUrl} alt="" onError={() => setIconFailed(true)} />
                : <span className="admin-avatar-placeholder" />}
            </span>
            <DetailRows rows={[
              ['メールアドレス', message.senderEmail],
              ['ニックネーム', message.senderNickname],
            ]} />
          </div>
          <div className="message-detail-body">
            <DetailRows rows={[['内容', message.messageBody]]} />
          </div>
          <time className="message-detail-time" dateTime={message.sentAt}>
            {sentAtFormatter.format(new Date(message.sentAt))}
          </time>
          <div className="admin-card-actions">
            {/* イベント3: G052 に D007 を重ねて表示する。 */}
            <button type="button" className="admin-btn admin-btn-danger" onClick={onDelete} ref={deleteButton}>削除する</button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default function AdminMessageDetail() {
  const { id } = useParams()
  return <MessageDetailPage key={id} id={id} />
}

function MessageDetailPage({ id }) {
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [deleteDialog, setDeleteDialog] = useState(null)
  const deleteButton = useRef(null)
  const message = result?.message

  useEffect(() => {
    let ignore = false
    getMessageDetail(id).then(
      (data) => { if (!ignore) setResult(data ? { message: data } : { error: 'NOT_FOUND' }) },
      (error) => { if (!ignore) setResult({ error: error.message }) },
    )
    return () => { ignore = true }
  }, [id])

  useEffect(() => {
    if (message) markMessageAsRead(id)
  }, [id, message])

  function closeDelete() {
    setDeleteDialog(null)
    requestAnimationFrame(() => deleteButton.current?.focus())
  }

  // D007 イベント2: 削除が成功したら D008 を重ねて表示する。
  async function confirmDelete() {
    setDeleteDialog({ pending: true })
    try {
      await deleteMessage(id)
      setDeleteDialog({ complete: true })
    } catch (error) {
      setDeleteDialog({ error: DELETE_ERRORS[error.message] ?? 'メッセージを削除できませんでした。' })
    }
  }

  return (
    <>
      <div className="admin-page message-detail-page" inert={deleteDialog !== null}>
        {/* イベント1: G051 感謝メッセージ一覧に戻る。 */}
        <AdminHeader title="感謝メッセージ詳細" onBack={() => navigate(ROUTES.list)} />
        <main className="admin-main">
          <div className="admin-container">
            {!result && <p className="admin-message" role="status">読み込み中…</p>}
            {result?.error && (
              <p className="admin-message error" role="alert">
                {result.error === 'NOT_FOUND' ? '感謝メッセージが見つかりません。' : '感謝メッセージを取得できませんでした。'}
              </p>
            )}
            {message && <MessageCards message={message} onDelete={() => setDeleteDialog({})} deleteButton={deleteButton} />}
          </div>
        </main>
      </div>
      {deleteDialog?.complete && (
        <AdminMessageHideComplete onBack={() => navigate(ROUTES.list, { replace: true })} />
      )}
      {deleteDialog && !deleteDialog.complete && (
        <AdminMessageHide
          onClose={closeDelete}
          onConfirm={confirmDelete}
          pending={deleteDialog.pending}
          error={deleteDialog.error}
        />
      )}
    </>
  )
}
