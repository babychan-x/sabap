// ログイン前の画面（AuthLayout を使う画面）のイラスト（12/1 作成）。
// G001 のロゴと同じ、平らな青の塗り。カードの上の <div className="auth-icon"> の中に置くと、ゆっくり浮く。
// 「Done」の付くものは、右下に青いチェックの丸があり、表示したときに一度ぽんと出る（AuthLayout.css の auth-pop）。
//
//   EnvelopeIllust   封筒と手紙（メールを送る画面: G002・G007）
//   MailSentIllust   封筒＋チェック（メール送信完了: G003・G008）
//   LockIllust       鍵（パスワードの画面: G009・G025）
//   LockDoneIllust   鍵＋チェック（再設定完了: G010・G026）
//   LogoutIllust     扉と、外へ出る矢印（ログアウト確認: G038）
//   PostDoneIllust   ログイン画面のロゴ（フォルダ＋虫眼鏡）＋チェック（投稿完了: G023・G031）
//   TrashIllust      ゴミ箱（削除の確認ダイアログ: D001）
//   TrashDoneIllust  ゴミ箱＋チェック（削除完了ダイアログ: D002）

// 右下の青いチェックの丸（白い縁取り＋青い丸）
function CheckBadge({ cx, cy }) {
  return (
    <g className="auth-pop">
      <circle cx={cx} cy={cy} r="12" fill="#ffffff" />
      <circle cx={cx} cy={cy} r="9.5" fill="#3b82f6" />
      <path
        d={`M${cx - 4.5} ${cy + 0.2}L${cx - 1.2} ${cy + 3.3}L${cx + 4.6} ${cy - 3}`}
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

export function EnvelopeIllust() {
  return (
    <svg width="112" height="112" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* 中から少し見える手紙 */}
      <rect x="17" y="10" width="30" height="26" rx="3" fill="#ffffff" stroke="#cfe2f8" strokeWidth="1.5" />
      <path d="M22 17H42M22 22H38" stroke="#93c0ec" strokeWidth="2.2" strokeLinecap="round" />
      {/* 封筒 */}
      <path d="M8 26C8 24.3 9.3 23 11 23H53C54.7 23 56 24.3 56 26V50C56 51.7 54.7 53 53 53H11C9.3 53 8 51.7 8 50V26Z" fill="#5299e0" />
      <path d="M8.5 25L32 41L55.5 25" stroke="#4990d6" strokeWidth="3" strokeLinejoin="round" fill="none" />
      <path d="M9.5 52L26 37M54.5 52L38 37" stroke="#4990d6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function MailSentIllust() {
  return (
    <svg width="112" height="112" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M6 22C6 20.3 7.3 19 9 19H49C50.7 19 52 20.3 52 22V46C52 47.7 50.7 49 49 49H9C7.3 49 6 47.7 6 46V22Z" fill="#5299e0" />
      <path d="M6.5 21L29 36L51.5 21" stroke="#4990d6" strokeWidth="3" strokeLinejoin="round" fill="none" />
      <CheckBadge cx={48} cy={46} />
    </svg>
  )
}

export function LockIllust() {
  return (
    <svg width="112" height="112" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M22 28V21C22 15.5 26.5 11 32 11C37.5 11 42 15.5 42 21V28" stroke="#4990d6" strokeWidth="5.5" strokeLinecap="round" />
      <rect x="12" y="26" width="40" height="30" rx="7" fill="#5299e0" />
      <circle cx="32" cy="39" r="4.5" fill="#ffffff" />
      <rect x="30" y="41" width="4" height="8" rx="2" fill="#ffffff" />
    </svg>
  )
}

export function LockDoneIllust() {
  return (
    <svg width="112" height="112" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M18 26V19C18 13.5 22.5 9 28 9C33.5 9 38 13.5 38 19V26" stroke="#4990d6" strokeWidth="5.5" strokeLinecap="round" />
      <rect x="8" y="24" width="40" height="30" rx="7" fill="#5299e0" />
      <circle cx="28" cy="37" r="4.5" fill="#ffffff" />
      <rect x="26" y="39" width="4" height="8" rx="2" fill="#ffffff" />
      <CheckBadge cx={48} cy={48} />
    </svg>
  )
}

export function LogoutIllust() {
  return (
    <svg width="112" height="112" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* 扉の枠 */}
      <path d="M12 10C12 8.3 13.3 7 15 7H37C38.7 7 40 8.3 40 10V54C40 55.7 38.7 57 37 57H15C13.3 57 12 55.7 12 54V10Z" fill="#cfe2f8" />
      {/* 開いた扉 */}
      <path d="M12 9.5L31 14V60L12 55.5V9.5Z" fill="#5299e0" />
      <circle cx="26.5" cy="36" r="2.2" fill="#ffffff" />
      {/* 外へ出る矢印 */}
      <path d="M42 32H58" stroke="#4990d6" strokeWidth="5" strokeLinecap="round" />
      <path d="M51 24.5L58.5 32L51 39.5" stroke="#4990d6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ログイン画面のロゴ（フォルダ＋虫眼鏡）に、青いチェックを付けたもの（投稿完了: G023）
export function PostDoneIllust() {
  return (
    <svg width="112" height="112" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M8 16C8 13.8 9.8 12 12 12H23L27 17H46C48.2 17 50 18.8 50 21V24H8V16Z" fill="#4990d6" />
      <path d="M6 23C6 21.3 7.3 20 9 20H49C50.7 20 52 21.3 52 23L48.5 41C48.1 42.7 46.6 44 44.8 44H10C8.3 44 7 42.6 7 41L6 23Z" fill="#5299e0" />
      <circle cx="30" cy="31" r="7.5" fill="#ffffff" />
      <circle cx="30" cy="31" r="5" stroke="#4990d6" strokeWidth="2.6" fill="#eef6ff" />
      <path d="M26 35.5L22 39.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      <CheckBadge cx={48} cy={46} />
    </svg>
  )
}

// ゴミ箱（削除の確認ダイアログ: D001）。削除は取り消せないので、やわらかいピンクにした
export function TrashIllust() {
  return (
    <svg width="88" height="88" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* ふた */}
      <rect x="10" y="13" width="44" height="7" rx="3.5" fill="#f28aa6" />
      <path d="M25 13V10.5C25 9.1 26.1 8 27.5 8H36.5C37.9 8 39 9.1 39 10.5V13" stroke="#f28aa6" strokeWidth="4" strokeLinecap="round" />
      {/* 本体 */}
      <path d="M14 23H50L47 53C46.8 55.3 44.9 57 42.6 57H21.4C19.1 57 17.2 55.3 17 53L14 23Z" fill="#f9b4c6" />
      <path d="M25 31V48M32 31V48M39 31V48" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  )
}

// ゴミ箱＋青いチェック（削除完了ダイアログ: D002）。チェックは一度ぽんと出る
export function TrashDoneIllust() {
  return (
    <svg width="88" height="88" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="6" y="13" width="40" height="7" rx="3.5" fill="#cfe2f8" />
      <path d="M19 13V10.5C19 9.1 20.1 8 21.5 8H30.5C31.9 8 33 9.1 33 10.5V13" stroke="#cfe2f8" strokeWidth="4" strokeLinecap="round" />
      <path d="M9 23H43L40.3 51C40.1 53.3 38.2 55 35.9 55H16.1C13.8 55 11.9 53.3 11.7 51L9 23Z" fill="#a9c8ef" />
      <path d="M20 31V46M26 31V46M32 31V46" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
      <CheckBadge cx={47} cy={47} />
    </svg>
  )
}
