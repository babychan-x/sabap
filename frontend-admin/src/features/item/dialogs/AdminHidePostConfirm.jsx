// D015 投稿非表示確認
import AdminDialog from '../../../components/AdminDialog'
import './AdminHidePostConfirm.css'

export default function AdminHidePostConfirm({ onClose, onConfirm, pending, error }) {
  return (
    <PostVisibilityConfirmDialog
      title="この投稿を非表示にしますか？"
      onClose={onClose}
      onConfirm={onConfirm}
      pending={pending}
      error={error}
    >
      不適切な投稿内容のため非表示にします。
    </PostVisibilityConfirmDialog>
  )
}

export function PostVisibilityConfirmDialog({ title, onClose, onConfirm, pending, error, children }) {
  return (
    <div className="post-detail-dialog">
      <AdminDialog
        icon="warning"
        title={title}
        onClose={pending ? undefined : onClose}
        actions={(
          <>
            <button type="button" className="admin-btn admin-btn-muted" onClick={onClose} disabled={pending} autoFocus>戻る</button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={onConfirm} disabled={pending}>
              {pending ? '処理中…' : '確認'}
            </button>
          </>
        )}
      >
        {children}
        {error && <p className="admin-error-summary" role="alert">{error}</p>}
      </AdminDialog>
    </div>
  )
}
