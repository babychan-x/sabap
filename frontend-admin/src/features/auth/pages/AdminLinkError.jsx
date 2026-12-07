// G065 リンクエラー（管理者） / features/auth/pages/AdminLinkError.jsx / API なし
import './AdminLinkError.css'

export default function AdminLinkError() {
  return (
    <div className="admin-page admin-link-error-page">
      <div className="admin-link-error-band" aria-hidden="true" />
      <main className="admin-main">
        <div className="admin-container-narrow admin-complete admin-link-error-content">
          <span className="admin-link-error-icon" aria-hidden="true" />
          <h1 className="admin-complete-heading">リンクの有効期限が切れています</h1>
          <p className="admin-complete-text">
            有効期限を過ぎたため、<br />
            このリンクはご利用いただけません。<br />
            お手数ですが、もう一度お試しください。
          </p>
        </div>
      </main>
    </div>
  )
}
