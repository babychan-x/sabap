// G050 申請詳細 / features/application/pages/AdminApplyDetail.jsx / I-2（仮）
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApplicationDetail, updateApplicationDecision } from '../../../api/applications'
import AdminHeader from '../../../components/AdminHeader'
import { ImageIcon } from '../../../components/AdminIcons'
import AdminApprove from '../dialogs/AdminApprove'
import AdminApproveComplete from '../dialogs/AdminApproveComplete'
import AdminReject from '../dialogs/AdminReject'
import AdminRejectComplete from '../dialogs/AdminRejectComplete'
import { formatFoundLocation } from '../../../utils/location'
import { formatDateTime } from '../../../utils/date'
import { STORAGE_STATUS_LABELS } from '../../../utils/labels'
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
    : (
      // 写真がないとき・表示できないときは、画像の絵（12/11。前は文字だけ）
      <div className="apply-detail-photo apply-detail-photo-empty">
        <ImageIcon size={40} />
        <span className="admin-visually-hidden">{src ? '写真を表示できません' : '写真なし'}</span>
      </div>
    )
}

function ItemCard({ item }) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const touchStart = useRef(null)
  const photos = item.postImageUrls ?? []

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
        className="admin-photos-track apply-detail-item-photo"
        onTouchStart={(event) => { touchStart.current = event.touches[0] }}
        onTouchEnd={endSwipe}
        onTouchCancel={() => { touchStart.current = null }}
      >
        <DetailPhoto key={photoIndex} src={photos[photoIndex]} alt={`${item.itemName}の写真 ${photoIndex + 1}`} />
      </div>
      {photos.length > 1 && (
        <div className="admin-photo-dots" role="group" aria-label="落とし物の写真を切り替える">
          {photos.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`写真 ${index + 1}枚目`}
              aria-current={index === photoIndex ? 'true' : undefined}
              onClick={() => setPhotoIndex(index)}
            />
          ))}
        </div>
      )}
      <h2 className="admin-detail-title apply-detail-item-name">{item.itemName}</h2>
      <DetailRows rows={[
        ['カテゴリー', item.itemCategory],
        ['拾得日時', formatDateTime(item.foundAt)],
        ['拾得場所', formatFoundLocation(item)], // 号館・階数・詳細の3つをつなげる（12/13）
        ['保管場所', STORAGE_STATUS_LABELS[item.itemStatus] ?? ''], // （補足欄 storageNote は DB の列が削除されたのでやめた。12/13）
        ['特徴', item.itemDescription?.trim() || '特になし'],
        ['保管期限', `${formatDateTime(item.storageDeadline)} まで`],
      ]} />
    </section>
  )
}

function ApplicationCards({ item, applications, onOpenDialog }) {
  const [index, setIndex] = useState(0)
  const application = applications[index]

  function openDialog(kind, trigger) {
    onOpenDialog({ kind, trigger, applicationId: application.applicationId, itemName: item.itemName, nickname: application.nickname })
  }

  return (
    <div className="apply-detail-grid">
      <ItemCard item={item} />
      <section className="admin-card apply-detail-application">
        {/* 見出しと、申請の切り替え（前・次）。12/11: 前・次のボタンを、本文の左右から見出しの右に移した */}
        <div className="apply-detail-application-head">
          <h2 className="admin-detail-title" aria-live="polite">
            {application ? `申請内容（全${applications.length}件中${index + 1}件目）` : '申請内容'}
          </h2>
          {application && applications.length > 1 && (
            <div className="apply-detail-pager">
              {/* イベント3・4: 右側の申請だけを切り替える。 */}
              <button type="button" className="apply-detail-pager-btn" aria-label="前の申請" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
              </button>
              <button type="button" className="apply-detail-pager-btn" aria-label="次の申請" disabled={index === applications.length - 1} onClick={() => setIndex(index + 1)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"></polyline></svg>
              </button>
            </div>
          )}
        </div>
        {application ? (
          <>
            <div className="apply-detail-application-body">
              <div className="apply-detail-applicant">
                {application.iconUrl
                  ? <span className="admin-avatar"><img src={application.iconUrl} alt="申請者のアイコン" /></span>
                  : <span className="admin-avatar" aria-hidden="true"><span className="admin-avatar-placeholder" /></span>}
                <DetailRows rows={[
                  ['メールアドレス', application.email],
                  ['ニックネーム', application.nickname],
                ]} />
              </div>
              <div className="apply-detail-description">
                <DetailRows rows={[
                  ['落としたときの詳細', application.lostDetail],
                  ['落とし物の特徴', application.itemFeatures],
                ]} />
              </div>
              {/* イベント7: 添付写真をスクロールして確認する。 */}
              {application.applicationImageUrls?.length > 0 && (
                <div key={index} className="apply-detail-attachments" role="region" aria-label="申請写真" tabIndex={0}>
                  {application.applicationImageUrls.slice(0, 4).map((src, photo) => (
                    <DetailPhoto key={photo} src={src} alt={`申請写真 ${photo + 1}`} />
                  ))}
                </div>
              )}
            </div>
            {/* イベント5・6: D003・D005 を G050 の上に表示する。 */}
            {/*   12/11: カードの下の帯をやめて、ふつうのボタンにした（却下＝赤い枠、承認＝青） */}
            <div className="admin-card-actions">
              <button type="button" className="admin-btn admin-btn-danger" onClick={(event) => openDialog('reject', event.currentTarget)}>却下</button>
              <button type="button" className="admin-btn admin-btn-primary" onClick={(event) => openDialog('approve', event.currentTarget)}>承認</button>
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
