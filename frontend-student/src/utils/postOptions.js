// 落とし物の投稿（G021）と編集（G029）で使う、選択肢の一覧（12/1 作成）。
// 2つの画面で同じものを使うために、ここにまとめた（前は画面ごとに別の一覧で、食い違っていた）。
// ※ カテゴリー・号館の選択肢は、設計書に一覧がないため仮（内部設計書 第12章）。中身は G021 にあったものと同じ。
//    階数は 12/14 に実際の建物に合わせた（下の BUILDING_FLOORS）。

// カテゴリー（value = 保存する値、label = 画面に出す文字）
export const CATEGORY_OPTIONS = [
  { value: 'かばん・小物入れ', label: 'かばん・小物入れ' },
  { value: '衣類', label: '衣類' },
  { value: '装飾品', label: '装飾品' },
  { value: '文具・書籍', label: '文具・書籍' },
  { value: '電子機器', label: '電子機器' },
  { value: '生活用品', label: '生活用品' },
  { value: '貴重品', label: '貴重品（鍵、財布、学生証など）' },
  { value: 'その他', label: 'その他' },
]

// 1階から n 階までの選択肢を作る（例: floorsUpTo(3) → ['1階', '2階', '3階']）
const floorsUpTo = (n) => Array.from({ length: n }, (_, i) => `${i + 1}階`)

// 号館と、その号館の階数（12/14: 実際の建物の階数にした。ユーザーが確認した値。並びは 地下 → 下の階 → 上の階）
// 値の書き方（「地下1階」「1.5階」）は、友達が DB に入れたお試しデータと同じ
export const BUILDING_FLOORS = {
  '1号館': ['地下1階', ...floorsUpTo(14)],
  '2号館': ['地下1階', ...floorsUpTo(10)],
  '3号館': ['1階', '1.5階', '2階', '3階', '4階'],
  '4号館': floorsUpTo(10),
  '5号館': ['地下1階', ...floorsUpTo(12)],
  'その他': ['屋外', 'その他'],
}

// ---------- 発見場所 ----------
// 12/13: DB の変更（12/07）で、発見場所は3つの列に分かれた。保存も受け渡しも、3つのまま扱う:
//   building（号館。必須） ← lost_item_posts.building
//   floor（階数。必須）    ← lost_item_posts.floor
//   locationDetail（詳細。任意。未入力は空文字） ← lost_item_posts.location_detail
// 前は「号館＋全角スペース＋階数」の1つの文字（foundLocation）にくっつけて保存していた（joinLocation・splitLocation。12/13 にやめた）。

const LOCATION_SEPARATOR = '　' // 画面に出すときの区切り（全角スペース。前と同じ）

// 発見場所を、画面に出す1行の文字にする（例: 2号館・3階・エレベーターの前 → 「2号館 3階 エレベーターの前」。区切りは全角スペース）。発見場所を出す画面は、全部これを使う。
// 【仮】詳細が入っているときは、号館・階数の「その他」は出さない（例: その他・その他・体育館 → 「体育館」。
//       「その他 その他 体育館」だと読みにくいため。設計書に表示のきまりは無い。12/13）
// 投稿がまだ読み込めていない（null・undefined）ときは、空の文字を返す
export function formatFoundLocation(post) {
  const { building, floor, locationDetail } = post ?? {}
  const detail = (locationDetail ?? '').trim()
  const parts = [building, floor].filter((part) => part && !(detail && part === 'その他'))
  return [...parts, detail].filter(Boolean).join(LOCATION_SEPARATOR)
}

// 保存されている号館・階数を、選択肢（BUILDING_FLOORS）で選べる値にする（編集画面 G029 の初めの値に使う）。
// 一覧にない号館は空にする（選び直してもらう）。階数がその号館の一覧にないときは、階数を空にする。
export function toLocationChoices(building = '', floor = '') {
  if (!Object.hasOwn(BUILDING_FLOORS, building)) return { building: '', floor: '' }
  return { building, floor: BUILDING_FLOORS[building].includes(floor) ? floor : '' }
}
