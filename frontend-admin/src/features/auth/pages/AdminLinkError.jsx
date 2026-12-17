// G065 リンクエラー（管理者） / features/auth/pages/AdminLinkError.jsx / API なし
// 12/17: リンクが使えない理由（期限切れ・無効・使用済み）ごとに文言を変えた（学生用 G039 と同じ作り）。
//   理由は、前の画面が navigate('/link-error', { state: { reason } }) で渡す（api/auth.js の linkErrorReason）。
import { useLocation } from 'react-router-dom'
import { LinkOffIcon } from '../../../components/AdminIcons'
import './AdminLinkError.css'

// 理由ごとの見出しと説明（1つの要素が1行）。文言は設計書に無いので仮
const ERROR_MESSAGES = {
  // 期限切れ: もう一度メールを送って、新しいリンクを発行するよう促す
  expired: {
    title: 'リンクの有効期限が切れています',
    lines: [
      '有効期限を過ぎたため、このリンクはご利用いただけません。',
      'パスワードの再設定は、もう一度メールを送信して、新しいリンクを発行してください。',
      '招待の場合は、管理責任者にもう一度招待を依頼してください。',
    ],
  },
  // 無効: 無いリンク・新しいリンクを発行したので古くなったリンク
  invalid: {
    title: 'リンクが無効です',
    lines: [
      'このリンクはご利用いただけません。',
      '新しいリンクを発行した場合は、最新のメールのリンクを開いてください。',
    ],
  },
  // 使用済み: 登録・再設定が完了したリンク
  used: {
    title: 'このリンクは使用済みです',
    lines: [
      'このリンクは既に使用されています。',
      '同じリンクを再度ご利用いただくことはできません。',
    ],
  },
}

export default function AdminLinkError() {
  const location = useLocation()
  // 理由が渡されていない（アドレスを直接開いた など）ときは「無効」として出す（仮）
  const message = ERROR_MESSAGES[location.state?.reason] ?? ERROR_MESSAGES.invalid

  return (
    <div className="admin-page admin-link-error-page">
      {/* 画面名は設計書に無いので、ヘッダーは白い帯だけにする（ほかの画面のヘッダーと同じ見た目。12/11） */}
      <div className="admin-header admin-link-error-band" aria-hidden="true" />
      <main className="admin-main">
        <div className="admin-container-narrow admin-complete admin-link-error-content">
          <div className="admin-complete-icon admin-link-error-icon">
            <LinkOffIcon />
          </div>
          <h1 className="admin-complete-heading">{message.title}</h1>
          <p className="admin-complete-text">
            {message.lines.map((line, index) => (
              <span key={index}>
                {index > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
        </div>
      </main>
    </div>
  )
}
