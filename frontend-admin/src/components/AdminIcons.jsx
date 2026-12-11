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

// ---------------------------------------------------------------
// 12/11 追加: 入力・確認・完了画面の上のアイコン（ホーム G048 のメニューと同じ線の絵。全画面の見た目をホームにそろえるため）
// ---------------------------------------------------------------
const LINE_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

// 人と＋（管理者アカウントの招待: G055）
export function UserPlusIcon({ size = 40 }) {
  return (
    <svg width={size} height={size} {...LINE_PROPS}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
      <circle cx="8.5" cy="7" r="4"></circle>
      <line x1="20" y1="8" x2="20" y2="14"></line>
      <line x1="23" y1="11" x2="17" y2="11"></line>
    </svg>
  )
}

// 人と×（管理者アカウントの無効化: G057・G058）
export function UserXIcon({ size = 40 }) {
  return (
    <svg width={size} height={size} {...LINE_PROPS}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
      <circle cx="8.5" cy="7" r="4"></circle>
      <line x1="18" y1="8" x2="23" y2="13"></line>
      <line x1="23" y1="8" x2="18" y2="13"></line>
    </svg>
  )
}

// 扉と矢印（ログアウト: G064）
export function LogoutIcon({ size = 40 }) {
  return (
    <svg width={size} height={size} {...LINE_PROPS}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
      <polyline points="16 17 21 12 16 7"></polyline>
      <line x1="21" y1="12" x2="9" y2="12"></line>
    </svg>
  )
}

// 切れたリンク（リンクエラー: G065）
export function LinkOffIcon({ size = 36 }) {
  return (
    <svg width={size} height={size} {...LINE_PROPS}>
      <path d="M9 17H7A5 5 0 0 1 7 7h2"></path>
      <path d="M15 7h2a5 5 0 0 1 4 8"></path>
      <line x1="8" y1="12" x2="12" y2="12"></line>
      <line x1="2" y1="2" x2="22" y2="22"></line>
    </svg>
  )
}

// 封筒とチェック（メール送信完了: G042・G056）
export function MailCheckIcon({ size = 36 }) {
  return (
    <svg width={size} height={size} {...LINE_PROPS} strokeWidth="2">
      <path d="M22 12.5V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9"></path>
      <polyline points="22,6 12,13 2,6"></polyline>
      <polyline points="16 19 18 21 22 17"></polyline>
    </svg>
  )
}

// 写真がないときの画像の絵（一覧の写真の枠: G049・G051・G053・G060。G049 にあったものを共通にした。12/11）
export function ImageIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} {...LINE_PROPS}>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  )
}

// 右向きの矢印（一覧のカードの右端の「>」。G049 と同じ形。12/11）
export function ChevronRightIcon({ size = 18 }) {
  return (
    <svg className="admin-chevron" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="9 6 15 12 9 18"></polyline>
    </svg>
  )
}
