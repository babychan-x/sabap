// G050 申請詳細 / features/application/pages/AdminApplyDetail.jsx / I-2（仮）
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApplicationDetail, updateApplicationDecision } from '../../../api/applications'
import AdminHeader from '../../../components/AdminHeader'
import AdminApprove from '../dialogs/AdminApprove'
import AdminApproveComplete from '../dialogs/AdminApproveComplete'
import AdminReject from '../dialogs/AdminReject'
import AdminRejectComplete from '../dialogs/AdminRejectComplete'
import './AdminApplyDetail.css'

const ROUTES = { list: '/applications' }
const DECISION_ERRORS = {
  APPLICATION_NOT_PENDING: 'この申請はすでに処理されています。',
  APPROVAL_NOT_ALLOWED: 'この落とし物の申請は承認できません。',
  DECISION_UNAVAILABLE: '現在、承認・却下の処理はモックでのみ利用できます。',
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

function DetailPhoto({ src, alt }) {
  const [failed, setFailed] = useState(false)
  return src && !failed
    ? <img className="apply-detail-photo" src={src} alt={alt} draggable={false} onError={() => setFailed(true)} />
    : <div className="apply-detail-photo apply-detail-photo-empty">{src ? '写真を表示できません' : '写真なし'}</div>
}

function ItemCard({ item }) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const touchStart = useRef(null)
  const photos = item.photos ?? []

  // イベント2: スワイプで落とし物の画像と位置表示を切り替える。
  function movePhoto(offset) {
    setPhotoIndex((index) => Math.min(photos.length - 1, Math.max(0, index + offset)))
  }

  function endSwipe(event) {
    const start = touchStart.current
    const end = event.changedTouches[0]
    touchStart.current = null
    if (!start || !end || photos.length < 2) return

    const horizontal = end.clientX - start.clientX
    const vertical = end.clientY - start.clientY
    if (Math.abs(horizontal) > Math.max(40, Math.abs(vertical))) {
      movePhoto(horizontal < 0 ? 1 : -1)
    }
  }

  return (
    <section className="admin-card apply-detail-item">
      <div
        className="apply-detail-item-photo"
        onTouchStart={(event) => { touchStart.current = event.touches[0] }}
        onTouchEnd={endSwipe}
        onTouchCancel={() => { touchStart.current = null }}
      >
        <DetailPhoto key={photoIndex} src={photos[photoIndex]} alt={`${item.name}の写真 ${photoIndex + 1}`} />
      </div>
      {photos.length > 1 && (
        <div className="apply-detail-photo-nav" role="group" aria-label="落とし物の写真を切り替える">
          {photos.map((_, index) => (
            <button
              key={index}
              type="button"
              className="apply-detail-photo-dot"
              aria-label={`写真 ${index + 1}枚目`}
              aria-current={index === photoIndex ? 'true' : undefined}
              onClick={() => setPhotoIndex(index)}
            />
          ))}
        </div>
      )}
      <h2 className="apply-detail-title">{item.name}</h2>
      <DetailRows rows={[
        ['カテゴリー', item.category],
        ['拾得日時', item.foundDateTime],
        ['拾得場所', item.foundPlace],
        ['保管場所', (
          <>
            {item.storageStatus}
            {item.storageNote && <span className="apply-detail-storage-note">{item.storageNote}</span>}
          </>
        )],
        ['特徴', item.feature?.trim() || '特になし'],
        ['保管期限', `${item.storageDeadline} まで`],
      ]} />
    </section>
  )
}

function ApplicationCards({ item, applications, onOpenDialog }) {
  const [index, setIndex] = useState(0)
  const application = applications[index]

  function openDialog(kind, trigger) {
    onOpenDialog({ kind, trigger, applicationId: application.id, itemName: item.name, nickname: application.nickname })
  }

  return (
    <div className="apply-detail-grid">
      <ItemCard item={item} />
      <section className="admin-card apply-detail-application">
        <h2 className="apply-detail-title apply-detail-application-title" aria-live="polite">
          {application ? `申請内容（全${applications.length}件中${index + 1}件目）` : '申請内容'}
        </h2>
        {application ? (
          <>
            <div className="apply-detail-application-body">
              <div className="apply-detail-applicant">
                {application.iconUrl
                  ? <img className="apply-detail-avatar" src={application.iconUrl} alt="申請者のアイコン" />
                  : <span className="apply-detail-avatar apply-detail-avatar-placeholder" aria-hidden="true" />}
                <DetailRows rows={[
                  ['メールアドレス', application.email],
                  ['ニックネーム', application.nickname],
                ]} />
              </div>
              <div className="apply-detail-description">
                <DetailRows rows={[
                  ['落としたときの詳細', application.detail],
                  ['落とし物の特徴', application.feature],
                ]} />
                {/* イベント3・4: 右側の申請だけを切り替える。 */}
                {index > 0 && <button type="button" className="admin-btn apply-detail-prev" aria-label="前の申請" onClick={() => setIndex(index - 1)}>‹</button>}
                {index < applications.length - 1 && <button type="button" className="admin-btn apply-detail-next" aria-label="次の申請" onClick={() => setIndex(index + 1)}>›</button>}
              </div>
              {/* イベント7: 添付写真をスクロールして確認する。 */}
              {application.photos?.length > 0 && (
                <div key={index} className="apply-detail-attachments" role="region" aria-label="申請写真" tabIndex={0}>
                  {application.photos.slice(0, 4).map((src, photo) => (
                    <DetailPhoto key={photo} src={src} alt={`申請写真 ${photo + 1}`} />
                  ))}
                </div>
              )}
            </div>
            {/* イベント5・6: D003・D005 を G050 の上に表示する。 */}
            <div className="admin-btn-row apply-detail-actions">
              <button type="button" className="admin-btn apply-detail-approve" onClick={(event) => openDialog('approve', event.currentTarget)}>承認</button>
              <button type="button" className="admin-btn apply-detail-reject" onClick={(event) => openDialog('reject', event.currentTarget)}>却下</button>
            </div>
          </>
        ) : <p>申請がありません。</p>}
      </section>
    </div>
  )
}

export default function AdminApplyDetail() {
  const { itemId } = useParams()
  return <ApplicationDetailPage key={itemId} itemId={itemId} />
}

function ApplicationDetailPage({ itemId }) {
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [dialog, setDialog] = useState(null)

  useEffect(() => {
    let ignore = false
    getApplicationDetail(itemId).then(
      (data) => { if (!ignore) setResult(data ? { data } : { error: 'NOT_FOUND' }) },
      (error) => { if (!ignore) setResult({ error: error.message }) },
    )
    return () => { ignore = true }
  }, [itemId])

  function closeDialog() {
    setDialog(null)
    requestAnimationFrame(() => dialog.trigger.focus())
  }

  async function confirmDecision() {
    setDialog({ ...dialog, pending: true, error: null })
    try {
      await updateApplicationDecision(itemId, dialog.applicationId, dialog.kind)
      setDialog({ kind: dialog.kind, complete: true })
    } catch (error) {
      setDialog({
        ...dialog,
        pending: false,
        error: DECISION_ERRORS[error.message] ?? '申請を更新できませんでした。',
      })
    }
  }

  function backToList() {
    navigate(ROUTES.list, { replace: true })
  }

  return (
    <>
      <div className="admin-page apply-detail-page" inert={dialog !== null}>
        {/* イベント1: G049 申請一覧に戻る。 */}
        <AdminHeader title="受け取り申請詳細" onBack={() => navigate(ROUTES.list)} />
        <main className="admin-main">
          <div className="admin-container">
            {!result && <p role="status">読み込み中…</p>}
            {result?.error && (
              <p className="admin-error-summary" role="alert">
                {result.error === 'NOT_FOUND' ? '申請詳細が見つかりません。' : '申請詳細を取得できませんでした。'}
              </p>
            )}
            {result?.data && <ApplicationCards {...result.data} onOpenDialog={setDialog} />}
          </div>
        </main>
      </div>
      {dialog?.kind === 'approve' && (dialog.complete
        ? <AdminApproveComplete onBack={backToList} />
        : <AdminApprove itemName={dialog.itemName} nickname={dialog.nickname} onClose={closeDialog} onConfirm={confirmDecision} pending={dialog.pending} error={dialog.error} />
      )}
      {dialog?.kind === 'reject' && (dialog.complete
        ? <AdminRejectComplete onBack={backToList} />
        : <AdminReject itemName={dialog.itemName} nickname={dialog.nickname} onClose={closeDialog} onConfirm={confirmDecision} pending={dialog.pending} error={dialog.error} />
      )}
    </>
  )
}
