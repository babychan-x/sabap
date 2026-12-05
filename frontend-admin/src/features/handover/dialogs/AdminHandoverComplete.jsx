// D012 受け渡し完了
import AdminDialog from '../../../components/AdminDialog'
import './AdminHandoverComplete.css'

export default function AdminHandoverComplete({ itemName, onBack }) {
  return (
    <HandoverCompletionDialog title="受け渡しが完了しました" onBack={onBack}>
      『{itemName}』の受け渡しが完了しました。
    </HandoverCompletionDialog>
  )
}

export function HandoverCompletionDialog({ title, onBack, children }) {
  return (
    <div className="handover-detail-dialog handover-completion-dialog">
      <AdminDialog
        icon="success"
        title={title}
        actions={<button type="button" className="admin-btn admin-btn-muted" onClick={onBack} autoFocus>一覧に戻る</button>}
      >
        {children}
      </AdminDialog>
    </div>
  )
}
