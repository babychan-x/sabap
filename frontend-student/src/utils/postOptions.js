// 落とし物の投稿（G021）と編集（G029）で使う、選択肢の一覧（12/1 作成）。
// 2つの画面で同じものを使うために、ここにまとめた（前は画面ごとに別の一覧で、食い違っていた）。
// ※ カテゴリー・号館・階数の選択肢は、設計書に一覧がないため仮（内部設計書 第12章）。中身は G021 にあったものと同じ。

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

// 号館と、その号館の階数（仮の階数。実際の階数が決まったら号館ごとに変更する）
export const BUILDING_FLOORS = {
  '1号館': ['1階', '2階', '3階', '4階', '5階'],
  '2号館': ['1階', '2階', '3階', '4階', '5階'],
  '3号館': ['1階', '2階', '3階', '4階', '5階'],
  '4号館': ['1階', '2階', '3階', '4階', '5階'],
  '5号館': ['1階', '2階', '3階', '4階', '5階'],
  'その他': ['屋外', 'その他'],
}

// 発見場所は「号館＋全角スペース＋階数」の1つの文字列で保存する（例: 2号館と3階 → '2号館' + 全角スペース + '3階'。G021 と同じ形）
const LOCATION_SEPARATOR = '　' // 全角スペース

export function joinLocation(building, floor) {
  return `${building}${LOCATION_SEPARATOR}${floor}`
}

// 保存されている発見場所を、号館と階数に分ける。
// 一覧にない号館（前の形の仮データ「体育館」など）は、号館を空にする（編集画面で選び直してもらう）。
// 階数が一覧にないとき（「4号館」だけのときなど）は、階数を空にする。
export function splitLocation(location = '') {
  const [building = '', floor = ''] = location.split(LOCATION_SEPARATOR)
  if (!Object.hasOwn(BUILDING_FLOORS, building)) return { building: '', floor: '' }
  return { building, floor: BUILDING_FLOORS[building].includes(floor) ? floor : '' }
}
