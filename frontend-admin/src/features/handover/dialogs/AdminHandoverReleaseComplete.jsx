// D014 受け渡し解除完了
import { HandoverCompletionDialog } from './AdminHandoverComplete'

export default function AdminHandoverReleaseComplete({ itemName, onBack }) {
  return (
    <HandoverCompletionDialog title="解除が完了しました" onBack={onBack}>
      『{itemName}』の受け渡しの解除が完了しました。
    </HandoverCompletionDialog>
  )
}
