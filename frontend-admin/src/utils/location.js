// 発見場所の表示（12/13 作成。学生用 frontend-student/src/utils/postOptions.js の formatFoundLocation と同じ中身をコピー）
// DB の変更（12/07）で、発見場所は3つの列に分かれた:
//   building（号館。必須） ← lost_item_posts.building
//   floor（階数。必須）    ← lost_item_posts.floor
//   locationDetail（詳細。任意。未入力は空文字） ← lost_item_posts.location_detail
// 前は1つの文字（foundPlace・foundLocation）で持っていた（12/13 にやめた）。

const LOCATION_SEPARATOR = '　' // 画面に出すときの区切り（全角スペース。学生用と同じ）

// 発見場所を、画面に出す1行の文字にする（例: 2号館・3階・エレベーターの前 → 「2号館 3階 エレベーターの前」。区切りは全角スペース）。
// 発見場所を出す画面は、全部これを使う。
// 【仮】詳細が入っているときは、号館・階数の「その他」は出さない（例: その他・その他・体育館 → 「体育館」。学生用と同じ。12/13）
// 投稿がまだ読み込めていない（null・undefined）ときは、空の文字を返す
export function formatFoundLocation(post) {
  const { building, floor, locationDetail } = post ?? {}
  const detail = (locationDetail ?? '').trim()
  const parts = [building, floor].filter((part) => part && !(detail && part === 'その他'))
  return [...parts, detail].filter(Boolean).join(LOCATION_SEPARATOR)
}
