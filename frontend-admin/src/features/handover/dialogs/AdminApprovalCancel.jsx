// D009 承認取消確認
import { useState } from 'react'
import AdminDialog from '../../../components/AdminDialog'
import './AdminApprovalCancel.css'

export default function AdminApprovalCancel({ itemName, nickname, onClose, onConfirm, pending, error }) {
  const [reason, setReason] = useState('')
  const [missingReason, setMissingReason] = useState(false)

  function confirm() {
    if (!reason) {
      setMissingReason(true)
      return
    }
    onConfirm(reason)
  }

  return (
    <div className="handover-detail-dialog">
      <AdminDialog
        icon="warning"
        title="この承認を取り消しますか？"
        onClose={pending ? undefined : onClose}
        actions={(
          <>
            <button type="button" className="admin-btn admin-btn-muted" onClick={onClose} disabled={pending} autoFocus>戻る</button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={confirm} disabled={pending}>
              {pending ? '処理中…' : '確認'}
            </button>
          </>
        )}
      >
        <p>『{itemName}』の「{nickname}」への受け渡しの承認を取り消します。</p>
        <fieldset
          className="handover-detail-reasons"
          disabled={pending}
          aria-describedby={missingReason ? 'handover-cancel-reason-error' : undefined}
          onChange={(event) => {
            setReason(event.target.value)
            setMissingReason(false)
          }}
        >
          <legend>取消理由（必須）</legend>
          <label><input type="radio" name="approval-cancel-reason" value="mistake" required /> 誤操作による承認</label>
          <label><input type="radio" name="approval-cancel-reason" value="identity" required /> 対面での本人確認により持ち主ではないと判断したため</label>
        </fieldset>
        {missingReason && <p id="handover-cancel-reason-error" className="admin-error-summary" role="alert">取消理由を選択してください。</p>}
        {error && <p className="admin-error-summary" role="alert">{error}</p>}
      </AdminDialog>
    </div>
  )
}
