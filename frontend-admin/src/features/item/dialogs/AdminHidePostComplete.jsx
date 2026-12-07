// D016 投稿非表示完了
import AdminDialog from '../../../components/AdminDialog'
import './AdminHidePostComplete.css'

export default function AdminHidePostComplete({ onBack }) {
  return (
    <PostVisibilityCompleteDialog
      title="投稿を非表示にしました"
      onBack={onBack}
    >
      この投稿はユーザーに表示されなくなりました
    </PostVisibilityCompleteDialog>
  )
}

export function PostVisibilityCompleteDialog({ title, onBack, children }) {
  return (
    <div className="post-detail-dialog post-detail-dialog-complete">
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
