import './AuthLayout.css'
import SoftBackground from './SoftBackground'

// ログイン前の画面（新規登録・パスワード再設定など）の外枠（12/1 作成）。
// 見た目は G001 ログイン画面と同じ：ゆっくり動く色の丸の背景＋真ん中に少し透けた白いカード。
// 中身はカードの中に入り、画面の上下の真ん中に置かれる（中身が長いときはスクロールする）。
//
// 使い方:
//   <AuthLayout onBack={() => navigate('/login')} label="新規登録">
//     …カードの中身…
//   </AuthLayout>
//
// 渡せるもの（いらなければ渡さない）:
//   onBack        戻るボタンを押したときの動き。渡さないと、戻るボタンを出さない（完了画面など）
//   backDisabled  true のとき、戻るボタンを押せなくする（送信中など）
//   label         カードの読み上げ用の名前（例: '新規登録'）
//   light         true のとき、背景の色を少し薄くする（マイページから入る画面: G025・G026・G038。12/1）
//
// カードの中で使える共通のクラス（AuthLayout.css）:
//   auth-icon（浮くアイコン）、auth-title（見出し）、auth-lead（説明文）、
//   auth-input-group / auth-input-icon / auth-input（アイコン付き入力欄）、auth-error（入力欄の下のエラー）、
//   auth-input-group--password ＋ auth-eye-btn（目のアイコン付きのパスワード欄）、auth-field（入力欄1つ分）、
//   auth-pop（完了のチェックマークが一度ぽんと出る）、
//   auth-form-error（まとめて出すエラー）、auth-btn-primary（青い丸いボタン）、auth-sr-only（読み上げ専用）
export default function AuthLayout({ onBack, backDisabled = false, label, light = false, children }) {
  return (
    <div className="auth-layout-wrapper">
      <main className="auth-layout">
        {/* 背景のやわらかい色のかたまり（G001 と同じ、ゆっくり動く飾り。共通部品 SoftBackground） */}
        <SoftBackground light={light} />

        {/* 戻るボタン（左上。丸い形、押すと縮む） */}
        {onBack && (
          <button
            type="button"
            className="auth-layout-back-btn"
            onClick={onBack}
            disabled={backDisabled}
            aria-label="戻る"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
        )}

        <div className="auth-layout-inner">
          <section className="auth-layout-card" aria-label={label}>
            {children}
          </section>
        </div>
      </main>
    </div>
  )
}
