// 利用者のアイコン（人型）の形・色の一覧と、アイコンの番号（users.icon_number）との変換（12/1 作成）。
// 見た目は components/UserAvatar.jsx。
//   番号 = 形の番号 × 色の数 + 色の番号 + 1   （形・色の番号は 0 から。1〜24。仮）

// 形（髪型）。どれも、頭・体は同じで、髪の形だけが違う
export const AVATAR_SHAPES = [
  { key: 'short', label: '短い髪' },
  { key: 'long', label: '長い髪' },
  { key: 'cap', label: '帽子' },
  { key: 'bun', label: 'おだんご' },
]

// 色（背景・体・髪）。やわらかいパステル調（ホーム・マイページのバッジや丸と同じ雰囲気）
export const AVATAR_COLORS = [
  { key: 'blue', label: '青', bg: '#dbeafe', fg: '#93c5fd', dark: '#5b9cf0' },
  { key: 'pink', label: 'ピンク', bg: '#ffe4e6', fg: '#fda4af', dark: '#f17891' },
  { key: 'green', label: '緑', bg: '#dcfce7', fg: '#86efac', dark: '#45c97a' },
  { key: 'orange', label: 'オレンジ', bg: '#ffedd5', fg: '#fdba74', dark: '#f39a4c' },
  { key: 'purple', label: 'むらさき', bg: '#ede9fe', fg: '#c4b5fd', dark: '#9d86f2' },
  { key: 'gray', label: 'グレー', bg: '#e8edf3', fg: '#c3ccd8', dark: '#8d9aad' },
]

// 形・色 → 番号
export function toIconNumber(shape, color) {
  return shape * AVATAR_COLORS.length + color + 1
}

// 番号 → 形・色（番号がない・範囲外のときは 0, 0）
export function fromIconNumber(iconNumber) {
  const n = Number(iconNumber)
  if (!Number.isInteger(n) || n < 1 || n > AVATAR_SHAPES.length * AVATAR_COLORS.length) {
    return { shape: 0, color: 0 }
  }
  return { shape: Math.floor((n - 1) / AVATAR_COLORS.length), color: (n - 1) % AVATAR_COLORS.length }
}
