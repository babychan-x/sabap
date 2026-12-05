// D008 メッセージ削除完了
import AdminDialog from '../../../components/AdminDialog'
import './AdminMessageHideComplete.css'

export default function AdminMessageHideComplete({ onBack }) {
  return (
    <div className="message-detail-delete-dialog message-delete-complete">
      <AdminDialog
        icon="success"
        title="メッセージを削除しました"
        actions={<button type="button" className="admin-btn admin-btn-muted" onClick={onBack} autoFocus>一覧に戻る</button>}
      >
        このメッセージはユーザーに表示されなくなりました
      </AdminDialog>
    </div>
  )
}
