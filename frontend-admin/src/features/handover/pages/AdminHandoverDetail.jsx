// G054 受け渡し詳細 / features/handover/pages/AdminHandoverDetail.jsx / K-2（仮）
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getHandoverDetail, markHandoverAsRead, updateHandover } from '../../../api/handovers'
import AdminHeader from '../../../components/AdminHeader'
import { ImageIcon } from '../../../components/AdminIcons'
import AdminApprovalCancel from '../dialogs/AdminApprovalCancel'
import AdminApprovalCancelComplete from '../dialogs/AdminApprovalCancelComplete'
import AdminHandoverConfirm from '../dialogs/AdminHandoverConfirm'
import AdminHandoverComplete from '../dialogs/AdminHandoverComplete'
import AdminHandoverReleaseConfirm from '../dialogs/AdminHandoverReleaseConfirm'
import AdminHandoverReleaseComplete from '../dialogs/AdminHandoverReleaseComplete'
import { formatFoundLocation } from '../../../utils/location'
import { formatDateTime } from '../../../utils/date'
import { STORAGE_STATUS_LABELS } from '../../../utils/labels'
import './AdminHandoverDetail.css'

const ROUTES = { list: '/handovers' }
const DIALOGS = {
  handover: { confirm: AdminHandoverConfirm, complete: AdminHandoverComplete },
  cancel: { confirm: AdminApprovalCancel, complete: AdminApprovalCancelComplete },
  release: { confirm: AdminHandoverReleaseConfirm, complete: AdminHandoverReleaseComplete },
}
const UPDATE_ERRORS = {
  NOT_FOUND: '対象の受け渡し物が見つかりません。',
  HANDOVER_UNAVAILABLE: '現在、この操作はモックでのみ利用できます。',
  INVALID_HANDOVER_STATE: '受け渡し状況が変更されたため、この操作を実行できません。',
  CANCEL_REASON_REQUIRED: '取消理由を選択してください。',
}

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
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState([])
  const slides = photos.length ? photos : [null]

  function updatePosition(event) {
    const { scrollLeft, clientWidth } = event.currentTarget
    if (clientWidth) setIndex(Math.min(slides.length - 1, Math.max(0, Math.round(scrollLeft / clientWidth))))
  }

  return (
    <div className="admin-photos handover-detail-photos">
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

function HandoverCards({ detail, onOpen }) {
  const { item, applicant, status } = detail
  const [iconFailed, setIconFailed] = useState(false)

  return (
    <div className="handover-detail-grid">
      <section className="admin-card handover-detail-item">
        <ItemPhotos name={item.itemName} photos={item.postImageUrls} />
        <h2 className="admin-detail-title">{item.itemName}</h2>
        <DetailRows rows={[
          ['カテゴリー', item.itemCategory],
          ['発見日時', formatDateTime(item.foundAt)],
          ['発見場所', formatFoundLocation(item)], // 号館・階数・詳細の3つをつなげる（12/13）
          ['保管場所', STORAGE_STATUS_LABELS[item.itemStatus] ?? ''], // （補足欄 storageNote は DB の列が削除されたのでやめた。12/13）
          ['特徴', item.itemDescription?.trim() || '特になし'],
          ['保管期限', `${formatDateTime(item.storageDeadline)} まで`],
        ]} />
      </section>
      <section className="admin-card handover-detail-applicant">
        <div className="handover-detail-content">
          <h2 className="admin-detail-title">受け渡し対象者</h2>
          <div className="handover-detail-profile">
            <span className="admin-avatar" aria-hidden="true">
              {applicant.iconUrl && !iconFailed
                ? <img src={applicant.iconUrl} alt="" onError={() => setIconFailed(true)} />
                : <span className="admin-avatar-placeholder" />}
            </span>
            <DetailRows rows={[
              ['メールアドレス', applicant.email],
              ['ニックネーム', applicant.nickname],
            ]} />
          </div>
          <DetailRows rows={[
            ['落としたときの詳細', applicant.lostDetail],
            ['落とし物の特徴', applicant.itemFeatures],
          ]} />
        <div className="admin-card-actions">
          {/* イベント2〜4: 受け渡し状況に応じた確認ダイアログを開く。 */}
          {status === 'before' && (
            <>
              <button type="button" className="admin-btn admin-btn-danger" onClick={(event) => onOpen('cancel', event.currentTarget)}>取消</button>
              <button type="button" className="admin-btn admin-btn-primary" onClick={(event) => onOpen('handover', event.currentTarget)}>受け渡す</button>
            </>
          )}
          {status === 'done' && (
            <button type="button" className="admin-btn admin-btn-secondary" onClick={(event) => onOpen('release', event.currentTarget)}>受け渡し済みの解除</button>
          )}
        </div>
        </div>
      </section>
    </div>
  )
}

export default function AdminHandoverDetail() {
  const { id } = useParams()
  return <HandoverDetailPage key={id} id={id} />
}

function HandoverDetailPage({ id }) {
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [dialog, setDialog] = useState(null)
  const detail = result?.detail
  const ConfirmDialog = dialog && DIALOGS[dialog.kind].confirm
  const CompleteDialog = dialog && DIALOGS[dialog.kind].complete

  useEffect(() => {
    let ignore = false
    getHandoverDetail(id).then(
      (data) => { if (!ignore) setResult(data ? { detail: data } : { error: 'NOT_FOUND' }) },
      (error) => { if (!ignore) setResult({ error: error.message }) },
    )
    return () => { ignore = true }
  }, [id])

  useEffect(() => {
    if (detail) markHandoverAsRead(id)
  }, [id, detail])

  function closeDialog() {
    setDialog(null)
    requestAnimationFrame(() => dialog.trigger.focus())
  }

  async function confirmAction(reason) {
    setDialog({ ...dialog, pending: true, error: null })
    try {
      const targetTab = await updateHandover(id, dialog.kind, reason)
      setDialog({ kind: dialog.kind, targetTab })
    } catch (error) {
      setDialog({
        ...dialog,
        pending: false,
        error: UPDATE_ERRORS[error.message] ?? '受け渡し情報を更新できませんでした。',
      })
    }
  }

  // イベント1: G053 の該当するタブに戻る。
  function backToList() {
    navigate(detail?.status === 'done' ? `${ROUTES.list}?tab=done` : ROUTES.list)
  }

  return (
    <>
      <div className="admin-page handover-detail-page" inert={dialog !== null}>
        <AdminHeader title={detail?.status === 'done' ? '受け渡し済み詳細' : '受け渡し物詳細'} onBack={backToList} />
        <main className="admin-main">
          <div className="admin-container">
            {!result && <p className="admin-message" role="status">読み込み中…</p>}
            {result?.error && (
              <p className="admin-message error" role="alert">
                {result.error === 'NOT_FOUND' ? '受け渡し物が見つかりません。' : '受け渡し詳細を取得できませんでした。'}
              </p>
            )}
            {detail && <HandoverCards detail={detail} onOpen={(kind, trigger) => setDialog({ kind, trigger })} />}
          </div>
        </main>
      </div>
      {dialog?.targetTab && (
        <CompleteDialog
          itemName={detail.item.itemName}
          onBack={() => navigate(`${ROUTES.list}?tab=${dialog.targetTab}`, { replace: true })}
        />
      )}
      {ConfirmDialog && !dialog.targetTab && (
        <ConfirmDialog
          itemName={detail.item.itemName}
          nickname={detail.applicant.nickname}
          onClose={closeDialog}
          onConfirm={confirmAction}
          pending={dialog.pending}
          error={dialog.error}
        />
      )}
    </>
  )
}
