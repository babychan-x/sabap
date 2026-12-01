import './UserAvatar.css'
import { AVATAR_COLORS, AVATAR_SHAPES, fromIconNumber } from '../utils/avatar'

// 利用者のアイコン（人型。形4種類 × 色6種類。12/1 作成）。
// 新規登録（G004）で選び、確認（G005）・マイページ（G024）などで表示する。
//
// アイコンの番号（users.icon_number）は数字1つなので、形と色の組み合わせを 1〜24 の番号にして保存する（仮）:
//   番号 = 形の番号 × 色の数 + 色の番号 + 1   （形・色の番号は 0 から）
// 番号がないとき（null）は、形0・色0 の人型を出す。形・色の一覧と番号の変換は utils/avatar.js。
//
// 使い方:
//   <UserAvatar iconNumber={me.iconNumber} size={64} />
//   <UserAvatar shape={1} color={3} size={52} />   （形と色を直接指定する。選ぶ画面で使う）

// 髪（形ごと）。頭の上・後ろに重ねる
function Hair({ shape, color }) {
  const c = color.dark
  switch (AVATAR_SHAPES[shape].key) {
    case 'long':
      // 肩まである長い髪（頭の後ろに出す）
      return <path d="M15.5 25 C15.5 13 21.5 9 28 9 C34.5 9 40.5 13 40.5 25 L41.5 39 C37 41.5 19 41.5 14.5 39 Z" fill={c} />
    case 'cap':
      // 帽子（丸い山＋右に出たつば）
      return (
        <>
          <path d="M17.2 21.5 C17.2 13.5 22 9.5 28 9.5 C34 9.5 38.8 13.5 38.8 21.5 Z" fill={c} />
          <path d="M27 20 H44.5 C46 20 46.5 23.5 44.5 23.5 H27 Z" fill={c} />
        </>
      )
    case 'bun':
      // 頭の上のおだんご＋前髪
      return (
        <>
          <circle cx="28" cy="8.5" r="5.5" fill={c} />
          <path d="M17.5 22 C17.5 14 22.5 11 28 11 C33.5 11 38.5 14 38.5 22 C35 18.5 31.5 17.5 28 17.5 C24.5 17.5 21 18.5 17.5 22 Z" fill={c} />
        </>
      )
    default:
      // 短い髪（前髪）
      return <path d="M17 23 C17 13.5 22.5 10 28 10 C33.5 10 39 13.5 39 23 C36.5 18.5 32 16.5 28 16.5 C24 16.5 19.5 18.5 17 23 Z" fill={c} />
  }
}

export default function UserAvatar({ iconNumber, shape, color, size = 56, className = '' }) {
  // 形・色を直接指定されなかったときは、番号から決める
  const picked = shape === undefined || color === undefined ? fromIconNumber(iconNumber) : { shape, color }
  const col = AVATAR_COLORS[picked.color]
  const isLong = AVATAR_SHAPES[picked.shape].key === 'long'
  return (
    <span className={`user-avatar ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 56 56" width={size} height={size}>
        <rect width="56" height="56" fill={col.bg} />
        {/* 長い髪は、頭と体の後ろに描く */}
        {isLong && <Hair shape={picked.shape} color={col} />}
        {/* 体 */}
        <path d="M8 58 C8 45 17 39 28 39 C39 39 48 45 48 58 Z" fill={col.fg} />
        {/* 頭 */}
        <circle cx="28" cy="24" r="10.5" fill={col.fg} />
        {/* 髪（長い髪以外は、頭の上に重ねる） */}
        {!isLong && <Hair shape={picked.shape} color={col} />}
      </svg>
    </span>
  )
}
