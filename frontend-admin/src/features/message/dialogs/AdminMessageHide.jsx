// D007 メッセージ削除確認
import AdminDialog from '../../../components/AdminDialog'
import './AdminMessageHide.css'

export default function AdminMessageHide({ onClose, onConfirm, pending, error }) {
  return (
    <div className="message-detail-delete-dialog">
      <AdminDialog
        icon="warning"
        title="このメッセージを削除しますか？"
        onClose={pending ? undefined : onClose}
        actions={(
          <>
            <button type="button" className="admin-btn admin-btn-muted" onClick={onClose} disabled={pending} autoFocus>戻る</button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={onConfirm} disabled={pending}>
              {pending ? '削除中…' : '確認'}
            </button>
          </>
        )}
      >
        削除したメッセージは元に戻せません。
        {error && <p className="admin-error-summary" role="alert">{error}</p>}
      </AdminDialog>
    </div>
  )
}
