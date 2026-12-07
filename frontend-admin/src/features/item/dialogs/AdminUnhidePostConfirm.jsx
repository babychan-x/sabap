// D017 投稿非表示解除確認
import { PostVisibilityConfirmDialog } from './AdminHidePostConfirm'
import './AdminUnhidePostConfirm.css'

export default function AdminUnhidePostConfirm({ onClose, onConfirm, pending, error }) {
  return (
    <PostVisibilityConfirmDialog
      title="この投稿を再度表示しますか？"
      onClose={onClose}
      onConfirm={onConfirm}
      pending={pending}
      error={error}
    >
      非表示を解除します。
    </PostVisibilityConfirmDialog>
  )
}
