// G033 受け取り申請一覧画面（studentApplyList）
// 主なAPI（仮）: E-1 受け取り申請一覧（GET /api/student/applications）、申請を既読にする（パスは仮）
// 置き場所: src/features/application/pages/StudentApplyList.jsx（App.jsx: /mypage/applications）
// 見た目は G027（StudentMyPostList）の一覧に合わせている。

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApplications, isNewResult, markApplicationRead } from '../../../api/applications'
import { formatDateTime } from '../../../utils/date'
import './StudentApplyList.css'
import ScreenLayout from '../../../components/ScreenLayout'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  mypage: '/mypage', // G024 マイページ
  approvalDetail: (applicationId) => `/applications/${applicationId}/approval`, // G014 承認詳細
  applyResultDetail: (applicationId) => `/mypage/applications/${applicationId}/result`, // G015 申請結果詳細（12/4 に別の画面にした）
  handedOverDetail: (applicationId) => `/mypage/applications/${applicationId}/handed-over`, // G034 受け渡し済み詳細
}

// 申請状況のバッジ（ピル型）。外部設計書 第3.0版 G033 項番3: 「承認待ち」「承認済み」「却下済み」「期限切れ」、受け渡し済みなら「受け渡し済み」
//   12/02: 第3.0版に合わせた（前は「承認」「却下」「済」「取り下げ済み」）。色は設計書に記載なし（仮）
const BADGES = {
  PENDING: { label: '承認待ち', className: 'pending' },
  APPROVED: { label: '承認済み', className: 'approved' },
  REJECTED: { label: '却下済み', className: 'rejected' },
  EXPIRED: { label: '期限切れ', className: 'expired' },
  HANDED_OVER: { label: '受け渡し済み', className: 'handed-over' },
}

// バッジの種類を決める（受け渡し済みなら「済」、それ以外は申請状況のまま）
const badgeKey = (application) => (application.isHandedOver ? 'HANDED_OVER' : application.applicationStatus)

// 結果（承認・却下）が出ていて、まだ確認していない申請に NEW マークを付ける（式は api/applications.js の isNewResult。G024 の「新着〇件」と同じ）
const isNew = isNewResult

// 案内文（文言は設計書に記載なし。旧スライドの文言）
const guideText = (application) => {
  if (application.isHandedOver) {
    return application.isMessageSent ? '' : '感謝メッセージを送信しましょう'
  }
  if (application.applicationStatus === 'APPROVED') return '受け取り期限を確認してください'
  return ''
}

// イベント2の遷移先（外部設計書 第3.0版）: 受け渡し済み → G034、承認済み・却下済み → G014、承認待ち・期限切れ → G015
//   G015 は、申請の ID で開く（12/4。前は G017 と同じ画面で、落とし物の ID で開いていた）
const detailPath = (application) => {
  if (application.isHandedOver) return ROUTES.handedOverDetail(application.applicationId)
  if (application.applicationStatus === 'APPROVED' || application.applicationStatus === 'REJECTED') {
    return ROUTES.approvalDetail(application.applicationId)
  }
  return ROUTES.applyResultDetail(application.applicationId)
}

// 落とし物の写真（写真がないとき／読み込めないときは、灰色の枠にアイコン。G027 と同じ）
function Thumbnail({ src, alt }) {
  const [failed, setFailed] = useState(false)

  if (src && !failed) {
    return <img src={src} alt={alt} className="apply-list-img" onError={() => setFailed(true)} />
  }
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  )
}

export default function StudentApplyList() {
  const navigate = useNavigate()

  // 取得結果（loading: 読み込み中かどうか）
  const [result, setResult] = useState({ loading: true, applications: [], error: '' })

  useEffect(() => {
    let ignore = false

    getApplications()
      .then((applications) => {
        if (!ignore) setResult({ loading: false, applications, error: '' })
      })
      .catch(() => {
        // 文言は設計書に記載なし（仮）
        if (!ignore) setResult({ loading: false, applications: [], error: '読み込めませんでした。時間をおいて、もう一度お試しください。' })
      })

    return () => {
      ignore = true
    }
  }, [])

  // イベント2: 申請カード選択 → 既読にして（NEW マークを消す）、申請状況に応じた詳細画面へ
  const handleSelect = (application) => {
    if (isNew(application)) {
      // 既読にできなくても、詳細画面は開く（失敗しても画面は止めない。仮）
      markApplicationRead(application.applicationId).catch(() => {})
    }
    navigate(detailPath(application))
  }

  const { loading, applications, error } = result

  return (
    <ScreenLayout softBackground
      title="受け取り申請一覧"
      onBack={() => navigate(ROUTES.mypage)}
      bottomNav="mypage"
    >
      {/* 入出力項目2: 受け取り申請一覧（ここだけスクロールする） */}
      <div className="apply-list">
        {loading && <p className="apply-list-message">読み込み中…</p>}

        {!loading && error && (
          <p className="apply-list-message error" role="alert">{error}</p>
        )}

        {!loading && !error && applications.length === 0 && (
          // 文言は設計書に記載なし（仮）
          <p className="apply-list-message">受け取り申請はまだありません。</p>
        )}

        {!loading &&
          applications.map((application) => {
            const badge = BADGES[badgeKey(application)]
            const guide = guideText(application)
            // 管理者に非表示にされた投稿は、写真・落とし物名の代わりに、非表示にされている旨を出す（第3.0版 項番3。申請状況はそのまま）
            const hidden = Boolean(application.post?.isHidden)
            const name = hidden ? 'この投稿は、管理者によって非表示にされています。' : application.post?.itemName ?? ''
            return (
              // 入出力項目3: 申請カード（イベント2）
              <button
                key={application.applicationId}
                type="button"
                // 結果を未確認の申請は、通知画面（G012）と同じく、行をうすい青にして右端に青い丸を付ける（12/4。前は写真の左上に「NEW」の帯）
                className={`apply-list-item ${isNew(application) ? 'unread' : ''}`}
                onClick={() => handleSelect(application)}
              >
                {/* 落とし物の画像 */}
                <div className="apply-list-img-wrapper">
                  <Thumbnail src={hidden ? null : application.post?.postImageUrls[0]} alt={hidden ? '' : name} />
                </div>

                <div className="apply-list-info">
                  <div className="apply-list-name-row">
                    {/* 申請状況のバッジ */}
                    {badge && <span className={`apply-list-badge ${badge.className}`}>{badge.label}</span>}
                    <p className={`apply-list-name ${hidden ? 'hidden-post' : ''}`}>{name}</p>
                  </div>
                  {/* 案内文（承認済み／受け渡し済みで感謝メッセージ未送信のときだけ） */}
                  {guide && <p className="apply-list-guide">{guide}</p>}
                  {/* 申請日時 */}
                  <p className="apply-list-date">{formatDateTime(application.appliedAt)}</p>
                </div>

                {/* 未読の印（青い丸）。読み上げでは「未読」と読む */}
                {isNew(application) && (
                  <span className="apply-list-unread-dot">
                    <span className="apply-list-sr-only">未読</span>
                  </span>
                )}

                <svg className="apply-list-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="9 6 15 12 9 18"></polyline>
                </svg>
              </button>
            )
          })}
      </div>

    </ScreenLayout>
  )
}
