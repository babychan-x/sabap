// D006 申請却下完了
import AdminDialog from '../../../components/AdminDialog'
import './AdminApproveComplete.css'

export default function AdminRejectComplete({ onBack }) {
  return (
    <div className="apply-complete-dialog">
      <AdminDialog
        icon="success"
        title={<>受け取り申請の<br />却下が完了しました</>}
        actions={<button type="button" className="admin-btn admin-btn-muted" onClick={onBack} autoFocus>一覧に戻る</button>}
      >
        申請の却下が正常に完了しました。
      </AdminDialog>
    </div>
  )
}
