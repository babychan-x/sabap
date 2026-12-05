// D011 受け渡し確認
import AdminDialog from '../../../components/AdminDialog'
import './AdminHandoverConfirm.css'

export default function AdminHandoverConfirm({ itemName, nickname, onClose, onConfirm, pending, error }) {
  return (
    <div className="handover-detail-dialog">
      <AdminDialog
        icon="warning"
        title="この受け渡しを実行しますか？"
        onClose={pending ? undefined : onClose}
        actions={(
          <>
            <button type="button" className="admin-btn admin-btn-muted" onClick={onClose} disabled={pending} autoFocus>戻る</button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={() => onConfirm()} disabled={pending}>
              {pending ? '処理中…' : '確認'}
            </button>
          </>
        )}
      >
        <p>『{itemName}』の「{nickname}」への受け渡しを行います。</p>
        <p>他の承認待ちの受け取り申請は自動的に却下されます。受け渡し完了の登録を取り消しても、却下された申請は復元されません。</p>
        {error && <p className="admin-error-summary" role="alert">{error}</p>}
      </AdminDialog>
    </div>
  )
}
