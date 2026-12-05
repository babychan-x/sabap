// D010 承認取消完了
import { HandoverCompletionDialog } from './AdminHandoverComplete'

export default function AdminApprovalCancelComplete({ itemName, onBack }) {
  return (
    <HandoverCompletionDialog title="承認を取り消しました" onBack={onBack}>
      『{itemName}』の受け渡しの承認を取り消しました。
    </HandoverCompletionDialog>
  )
}
