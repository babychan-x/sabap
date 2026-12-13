// G061 投稿詳細 / features/item/pages/AdminPostDetail.jsx / M-2（仮）
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPostDetail, markPostAsRead, updatePostVisibility } from '../../../api/posts'
import AdminHeader from '../../../components/AdminHeader'
import { ImageIcon } from '../../../components/AdminIcons'
import AdminHidePostConfirm from '../dialogs/AdminHidePostConfirm'
import AdminHidePostComplete from '../dialogs/AdminHidePostComplete'
import AdminUnhidePostConfirm from '../dialogs/AdminUnhidePostConfirm'
import AdminUnhidePostComplete from '../dialogs/AdminUnhidePostComplete'
import { formatFoundLocation } from '../../../utils/location'
import { formatDateTime } from '../../../utils/date'
import { STORAGE_STATUS_LABELS } from '../../../utils/labels'
import './AdminPostDetail.css'

const ROUTES = { list: '/posts', hiddenList: '/posts?tab=hidden' }
const UPDATE_ERRORS = {
  NOT_FOUND: '対象の投稿が見つかりません。',
  VISIBILITY_ALREADY_UPDATED: 'すでに投稿の表示状態が変更されています。',
  VISIBILITY_UNAVAILABLE: '現在、投稿の表示変更はモックでのみ確認できます。',
}

function PostPhotos({ photos = [], name }) {
  const track = useRef(null)
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState([])
  const slides = photos.length ? photos : [null]

  // イベント2: スワイプした写真の位置を丸ポチに反映する。
  function updatePosition(event) {
    const { clientWidth, scrollLeft } = event.currentTarget
    if (clientWidth) setIndex(Math.min(slides.length - 1, Math.max(0, Math.round(scrollLeft / clientWidth))))
  }

  return (
    <div className="admin-photos post-detail-photos">
      <div className="admin-photos-track" ref={track} onScroll={updatePosition}>
        {slides.map((src, position) => (
          <div className="admin-photo" key={position} aria-hidden={position !== index}>
            {src && !failed.includes(position)
              ? <img src={src} alt={`${name}の写真 ${position + 1}`} draggable={false} onError={() => setFailed((previous) => [...previous, position])} />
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
          {photos.map((_, position) => (
            <button
              key={position}
              type="button"
              aria-label={`全${photos.length}枚中${position + 1}枚目`}
              aria-current={position === index ? 'true' : undefined}
              onClick={() => track.current.scrollTo({ left: position * track.current.clientWidth })}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function PostCard({ post, actionRef, onOpen }) {
  const rows = [
    ['カテゴリー', post.itemCategory],
    ['拾得日時', formatDateTime(post.foundAt)],
    ['拾得場所', formatFoundLocation(post)], // 号館・階数・詳細の3つをつなげる（12/13）
    ['保管場所', STORAGE_STATUS_LABELS[post.itemStatus] ?? ''], // （補足欄 storageNote は DB の列が削除されたのでやめた。12/13）
    ['特徴', post.itemDescription?.trim() || '特になし'],
    ['保管期限', `${formatDateTime(post.storageDeadline)} まで`],
  ]

  return (
    <section className="admin-card post-detail-card">
      <div className="post-detail-grid">
        <PostPhotos photos={post.postImageUrls} name={post.itemName} />
        <div>
          <h2 className="admin-detail-title post-detail-title">{post.itemName}</h2>
          <dl className="admin-detail-list">
            {rows.map(([label, value]) => (
              <div key={label} className="admin-detail-row">
                <dt>{label}</dt>
                <dd className="admin-pre-wrap">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="admin-card-actions">
            {/* イベント3・4: 現在の表示状態に対応する確認ダイアログを開く。
                非表示にするのは赤い枠のボタン、解除するのは青いボタン（12/11。前は、カードの下の灰色の帯） */}
            <button
              type="button"
              className={`admin-btn ${post.isHidden ? 'admin-btn-primary' : 'admin-btn-danger'}`}
              ref={actionRef}
              onClick={onOpen}
            >
              {post.isHidden ? '投稿の非表示を解除する' : '投稿を非表示にする'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function AdminPostDetail() {
  const { id } = useParams()
  return <PostDetailPage key={id} id={id} />
}

function PostDetailPage({ id }) {
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [dialog, setDialog] = useState(null)
  const actionRef = useRef(null)
  const post = result?.post
  const ConfirmDialog = dialog?.hidden ? AdminHidePostConfirm : AdminUnhidePostConfirm
  const CompleteDialog = dialog?.hidden ? AdminHidePostComplete : AdminUnhidePostComplete

  useEffect(() => {
    let ignore = false
    getPostDetail(id).then(
      (data) => { if (!ignore) setResult(data ? { post: data } : { error: 'NOT_FOUND' }) },
      (error) => { if (!ignore) setResult({ error: error.message }) },
    )
    return () => { ignore = true }
  }, [id])

  useEffect(() => {
    if (post) markPostAsRead(id)
  }, [id, post])

  function closeDialog() {
    setDialog(null)
    requestAnimationFrame(() => actionRef.current?.focus())
  }

  async function confirmVisibility() {
    if (dialog.pending) return
    const { hidden } = dialog
    setDialog({ hidden, pending: true })
    try {
      await updatePostVisibility(id, hidden)
      setDialog({ hidden, complete: true })
    } catch (error) {
      setDialog({ hidden, error: UPDATE_ERRORS[error.message] ?? '投稿の表示状態を変更できませんでした。' })
    }
  }

  return (
    <>
      <div className="admin-page post-detail-page" inert={dialog !== null}>
        {/* イベント1: G060 の該当タブに戻る。 */}
        <AdminHeader title="投稿詳細" onBack={() => navigate(post?.isHidden ? ROUTES.hiddenList : ROUTES.list)} />
        <main className="admin-main">
          <div className="admin-container">
            {!result && <p className="admin-message" role="status">読み込み中…</p>}
            {result?.error && (
              <p className="admin-message error" role="alert">
                {result.error === 'NOT_FOUND' ? '投稿が見つかりません。' : '投稿詳細を取得できませんでした。'}
              </p>
            )}
            {post && <PostCard post={post} actionRef={actionRef} onOpen={() => setDialog({ hidden: !post.isHidden })} />}
          </div>
        </main>
      </div>
      {dialog?.complete && (
        <CompleteDialog onBack={() => navigate(dialog.hidden ? ROUTES.hiddenList : ROUTES.list, { replace: true })} />
      )}
      {dialog && !dialog.complete && (
        <ConfirmDialog onClose={closeDialog} onConfirm={confirmVisibility} pending={dialog.pending} error={dialog.error} />
      )}
    </>
  )
}
