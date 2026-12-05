// D004 申請承認完了
import AdminDialog from '../../../components/AdminDialog'
import './AdminApproveComplete.css'

export default function AdminApproveComplete({ onBack }) {
  return (
    <div className="apply-complete-dialog">
      <AdminDialog
        icon="success"
        title={<>受け取り申請の<br />承認が完了しました</>}
        actions={<button type="button" className="admin-btn admin-btn-muted" onClick={onBack} autoFocus>一覧に戻る</button>}
      >
        申請の承認が正常に完了しました。
      </AdminDialog>
    </div>
  )
}
