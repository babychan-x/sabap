import { EyeIcon } from './AdminIcons'

// パスワードの入力欄1つ分（ラベル・必須バッジ・補足・入力・目のボタン・エラー）。12/05 作成。
// G043 にあったものを、G045 でも使うので部品にした。見た目は共通のクラス（admin-field・admin-input-wrapper など）。
//
// 使い方:
//   const [show, setShow] = useState(false)
//   <AdminPasswordField
//     id="password" label="パスワード" placeholder="パスワードを入力"
//     help="半角英字・数字を含む8文字以上"      ← ラベルの下の補足（いらなければ渡さない）
//     value={password} onChange={(e) => setPassword(e.target.value)}
//     show={show} onToggle={() => setShow(!show)}
//     error={errors.password}                  ← エラーのときだけ文字を渡す
//   />
export default function AdminPasswordField({ id, label, placeholder, help, value, onChange, show, onToggle, error, autoComplete = 'new-password' }) {
  return (
    <div className="admin-field">
      <div className="admin-label-row">
        <span className="admin-badge-required">必須</span>
        <label className="admin-label" htmlFor={id}>
          {label}
        </label>
      </div>
      {help && (
        <p className="admin-field-help admin-field-help-top" id={`${id}-help`}>
          {help}
        </p>
      )}
      <div className={`admin-input-wrapper ${error ? 'has-error' : ''}`}>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className="admin-input"
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={64}
          value={value}
          onChange={onChange}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={[help ? `${id}-help` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined}
        />
        {/* 入力内容は伏せ字で表示する（設計書）。目のボタンで見られるようにする（外部設計書の画像にある） */}
        <button type="button" className="admin-input-eye" onClick={onToggle} aria-label={show ? 'パスワードを隠す' : 'パスワードを表示する'}>
          <EyeIcon hidden={!show} />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="admin-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
