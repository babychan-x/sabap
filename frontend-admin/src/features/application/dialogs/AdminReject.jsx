// D005 申請却下確認
import AdminDialog from '../../../components/AdminDialog'
import './AdminReject.css'

export default function AdminReject({ itemName, nickname, onClose }) {
  return (
    <AdminDialog
      icon="warning"
      title={`『${itemName}』の「${nickname}」からの受け取り申請を却下してよろしいですか？`}
      onClose={onClose}
      actions={(
        <>
          <button type="button" className="admin-btn admin-btn-muted" onClick={onClose} autoFocus>戻る</button>
          {/* 仮: G050 からの表示確認のみ。実行処理は未接続。 */}
          <button type="button" className="admin-btn admin-btn-danger-fill" disabled>却下する</button>
        </>
      )}
    />
  )
}
