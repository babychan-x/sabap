// D003 申請承認確認
import AdminDialog from '../../../components/AdminDialog'
import './AdminApprove.css'

export default function AdminApprove({ itemName, nickname, onClose, onConfirm, pending, error }) {
  return (
    <AdminDialog
      icon="warning"
      title={`『${itemName}』の「${nickname}」からの受け取り申請を承認してよろしいですか？`}
      onClose={pending ? undefined : onClose}
      actions={(
        <>
          <button type="button" className="admin-btn admin-btn-muted" onClick={onClose} disabled={pending} autoFocus>戻る</button>
          <button type="button" className="admin-btn admin-btn-primary" onClick={onConfirm} disabled={pending}>
            {pending ? '承認中…' : '承認する'}
          </button>
        </>
      )}
    >
      {error && <p className="admin-error-summary" role="alert">{error}</p>}
    </AdminDialog>
  )
}
