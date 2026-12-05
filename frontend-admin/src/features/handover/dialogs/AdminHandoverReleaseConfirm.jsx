// D013 受け渡し解除確認
import AdminDialog from '../../../components/AdminDialog'
import './AdminHandoverReleaseConfirm.css'

export default function AdminHandoverReleaseConfirm({ itemName, nickname, onClose, onConfirm, pending, error }) {
  return (
    <div className="handover-detail-dialog">
      <AdminDialog
        icon="warning"
        title="この受け渡しを解除しますか？"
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
        <p>『{itemName}』の「{nickname}」への受け渡しを解除します。</p>
        <p>受け渡し完了時に自動的に却下された受け取り申請は復元されません。</p>
        {error && <p className="admin-error-summary" role="alert">{error}</p>}
      </AdminDialog>
    </div>
  )
}
