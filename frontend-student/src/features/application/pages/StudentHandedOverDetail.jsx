// G034 受け渡し済み詳細画面（studentHandedOverDetail）
// 主なAPI（仮）: E-2 申請の詳細（GET /api/student/applications/{id}）
// 置き場所: src/features/application/pages/StudentHandedOverDetail.jsx（App.jsx: /mypage/applications/:id/handed-over）
// 見た目は G014（StudentApprovalDetail）と G019（StudentApplyConfirm）のカードに合わせている。

import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { getApplication } from '../../../api/applications'
import PhotoSlider from '../../../components/PhotoSlider'
import { formatDateTime } from '../../../utils/date'
import './StudentHandedOverDetail.css'
import ScreenLayout from '../../../components/ScreenLayout'
import { formatFoundLocation } from '../../../utils/postOptions'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  applyList: '/mypage/applications', // G033 受け取り申請一覧
  messageWrite: (applicationId) => `/mypage/applications/${applicationId}/message`, // G035 メッセージ記述
}

// 読み込めないときの文（設計書に記載なし。仮）
const LOAD_ERRORS = {
  NOT_FOUND: 'この申請は見つかりませんでした。',
  NOT_HANDED_OVER: 'この申請は、まだ受け渡しが済んでいません。',
}
const DEFAULT_LOAD_ERROR = '読み込めませんでした。時間をおいて、もう一度お試しください。'

export default function StudentHandedOverDetail() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams() // /mypage/applications/:id/handed-over の申請ID
  // 通知（G012）から来たか（12/1）。そのときは、戻るボタンで通知に戻り、G035 にも同じ目印を渡す
  const fromNotifications = location.state?.from === 'notifications'

  // 取得結果。「どのIDの結果か」と一緒に持つ（別の申請を開いた直後は「読み込み中」になる）
  const [result, setResult] = useState({ id: null, application: null, error: '' })
  const loading = result.id !== id

  useEffect(() => {
    let ignore = false

    getApplication(id)
      .then((application) => {
        if (ignore) return
        // 受け渡し済みでない申請を、URL を直接入力して開いたとき（仮）
        if (!application.isHandedOver) {
          setResult({ id, application: null, error: LOAD_ERRORS.NOT_HANDED_OVER })
          return
        }
        setResult({ id, application, error: '' })
      })
      .catch((err) => {
        if (!ignore) setResult({ id, application: null, error: LOAD_ERRORS[err.message] ?? DEFAULT_LOAD_ERROR })
      })

    return () => {
      ignore = true
    }
  }, [id])

  const application = loading ? null : result.application
  const item = application?.post // 申請した落とし物（mock/items.js の形）
  // 管理者に非表示にされた投稿は、投稿内容の代わりに、非表示にされている旨を出す（第3.0版 G034 項番5。申請内容はそのまま。12/02）
  const hidden = Boolean(item?.isHidden)

  return (
    <ScreenLayout softBackground
      title="申請結果の詳細"
      // 戻る → G033 受け取り申請一覧。通知から来たときは G012 通知（12/1）
      onBack={() => navigate(fromNotifications ? '/notifications' : ROUTES.applyList)}
      background="gray"
      footer={
        application && (
          <div className="handed-over-footer">
            <button
              type="button"
              className="handed-over-message-btn"
              onClick={() =>
                navigate(
                  ROUTES.messageWrite(application.applicationId),
                  fromNotifications ? { state: { from: 'notifications' } } : undefined
                )
              }
              // 感謝メッセージを送信済みなら押せない（設計書に記載なし。仮）
              disabled={application.isMessageSent}
            >
              {application.isMessageSent ? '感謝メッセージは送信済みです' : '感謝メッセージを書く'}
            </button>
          </div>
        )
      }
    >
      {/* 本文エリア（ここだけスクロールする） */}
      <div className="handed-over-content">
        {loading && <p className="handed-over-message">読み込み中…</p>}

        {!loading && result.error && (
          <p className="handed-over-message error" role="alert">{result.error}</p>
        )}

        {application && (
          <section className="handed-over-card">
            {/* 入出力項目2・3: 画像（スワイプで切り替え。イベント2）と画像位置表示 */}
            <PhotoSlider key={application.applicationId} images={hidden ? [] : item?.postImageUrls ?? []} alt={hidden ? '' : item?.itemName ?? ''}>
              {/* 入出力項目4: 申請結果スタンプ（「受け渡し済」） */}
              <span className="handed-over-stamp">受け渡し済</span>
            </PhotoSlider>

            <div className="handed-over-body">
              {/* 入出力項目5: 落とし物名 */}
              {hidden ? (
                <p className="handed-over-hidden-notice">この投稿は、管理者によって非表示にされています。</p>
              ) : (
                <h2 className="handed-over-item-name">{item?.itemName}</h2>
              )}

              <dl className="handed-over-list">
                {/* 投稿内容（カテゴリー〜特徴）。非表示の投稿では出さない */}
                {!hidden && (
                  <>
                    {/* 入出力項目6: カテゴリー */}
                    <div className="handed-over-row">
                      <dt>カテゴリー</dt>
                      <dd>{item?.itemCategory}</dd>
                    </div>
                    {/* 入出力項目7: 拾得日時 */}
                    <div className="handed-over-row">
                      <dt>拾得日時</dt>
                      <dd>{item ? formatDateTime(item.foundAt) : ''}</dd>
                    </div>
                    {/* 入出力項目8: 拾得場所 */}
                    <div className="handed-over-row">
                      <dt>拾得場所</dt>
                      <dd>{formatFoundLocation(item)}</dd>
                    </div>
                    {/* 入出力項目9: 特徴（未入力なら「特になし」） */}
                    <div className="handed-over-row">
                      <dt>特徴</dt>
                      <dd>{item?.itemDescription || '特になし'}</dd>
                    </div>
                  </>
                )}
                {/* 入出力項目10・11: 申請時に入力した、落としたときの詳細・落とし物の特徴（第3.0版。12/02 に「申請理由」から変えた） */}
                <div className="handed-over-row stacked">
                  <dt>落としたときの詳細</dt>
                  <dd className="handed-over-reason">{application.lostDetail}</dd>
                </div>
                <div className="handed-over-row stacked">
                  <dt>落とし物の特徴</dt>
                  <dd className="handed-over-reason">{application.itemFeatures}</dd>
                </div>
              </dl>
            </div>
          </section>
        )}
      </div>

    </ScreenLayout>
  )
}
