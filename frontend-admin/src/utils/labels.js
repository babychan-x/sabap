// DB の値（英語のコード）を、画面に出す日本語に変える対応表（管理者用。12/13 作成）。
// 学生用 frontend-student/src/utils/labels.js と同じ値（CLAUDE.md §5 で確定している値）。

// 保管場所ステータス（lost_item_posts.item_status）
export const STORAGE_STATUS_LABELS = {
  NOT_ARRIVED: '学生厚生未到着',
  ARRIVED: '学生厚生到着済み',
  RETURNED: '受け渡し済み',
  DISPOSED: '処分済み',
}
