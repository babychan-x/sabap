// D018 投稿非表示解除完了
import { PostVisibilityCompleteDialog } from './AdminHidePostComplete'
import './AdminUnhidePostComplete.css'

export default function AdminUnhidePostComplete({ onBack }) {
  return (
    <PostVisibilityCompleteDialog
      title="投稿を再度表示しました"
      onBack={onBack}
    >
      この投稿はユーザーに表示されるようになりました
    </PostVisibilityCompleteDialog>
  )
}
