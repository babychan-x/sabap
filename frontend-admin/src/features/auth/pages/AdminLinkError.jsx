// G065 リンクエラー（管理者） / features/auth/pages/AdminLinkError.jsx / API なし
import { LinkOffIcon } from '../../../components/AdminIcons'
import './AdminLinkError.css'

export default function AdminLinkError() {
  return (
    <div className="admin-page admin-link-error-page">
      {/* 画面名は設計書に無いので、ヘッダーは白い帯だけにする（ほかの画面のヘッダーと同じ見た目。12/11） */}
      <div className="admin-header admin-link-error-band" aria-hidden="true" />
      <main className="admin-main">
        <div className="admin-container-narrow admin-complete admin-link-error-content">
          <div className="admin-complete-icon admin-link-error-icon">
            <LinkOffIcon />
          </div>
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
