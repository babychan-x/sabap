// D005 申請却下確認
import AdminDialog from '../../../components/AdminDialog'
import './AdminReject.css'

export default function AdminReject({ itemName, nickname, onClose, onConfirm, pending, error }) {
  return (
    <AdminDialog
      icon="warning"
      title={`『${itemName}』の「${nickname}」からの受け取り申請を却下してよろしいですか？`}
      onClose={pending ? undefined : onClose}
      actions={(
        <>
          <button type="button" className="admin-btn admin-btn-muted" onClick={onClose} disabled={pending} autoFocus>戻る</button>
          <button type="button" className="admin-btn admin-btn-danger-fill" onClick={onConfirm} disabled={pending}>
            {pending ? '却下中…' : '却下する'}
          </button>
        </>
      )}
    >
      {error && <p className="admin-error-summary" role="alert">{error}</p>}
    </AdminDialog>
  )
}
