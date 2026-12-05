// 管理者用の画面で、何度も使うアイコン（線の絵の svg）。12/05 作成。
// アイコンのライブラリは使わない決まりなので、svg を直接書いている。色は currentColor（親の文字の色）になる。
//
// 使い方:
//   import { LockIcon, EyeIcon } from '../../../components/AdminIcons'
//   <LockIcon />                 鍵（パスワードの画面: G041・G043。大きさは size で変えられる）
//   <EyeIcon hidden={!show} />   目（パスワードの表示・非表示の切り替え。hidden のときは斜線あり）

// 鍵（G041 にあったものを、G043 でも使うので部品にした）
export function LockIcon({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" ry="2" fill="currentColor" fillOpacity="0.12"></rect>
      <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
      <circle cx="12" cy="15.5" r="1.3" fill="currentColor"></circle>
      <line x1="12" y1="16.5" x2="12" y2="18.5"></line>
    </svg>
  )
}

// 目（hidden のときは、斜線の入った目。学生用 G025 と同じ形）
export function EyeIcon({ hidden = false }) {
  return hidden ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  )
}

// チェックマーク（完了画面の丸の中: G044 など）
export function CheckIcon({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="5 12.5 10 17.5 19 7.5"></polyline>
    </svg>
  )
}
