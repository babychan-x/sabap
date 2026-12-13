// G015 申請結果詳細画面（studentApplyResultDetail）
// ※ 外部設計書 第3版（12/3 更新）の G015 の入出力項目・イベントに合わせている。
// 主なAPI（仮）: E-2 申請の詳細（api/applications.js の getApplication。仮データは mock/applications.js と mock/items.js）
// 置き場所: src/features/application/pages/StudentApplyResultDetail.jsx（App.jsx: /mypage/applications/:id/result。パスは仮）
// 開く画面: G033（承認待ち・期限切れの申請）、G012（承認の取り消し・期限切れ・受け渡しの解除の通知）
// 12/4: 新しく作った。前は G017（落とし物詳細。StudentItemDetail）と同じ画面にしていた（第3版で、別の画面・別のファイル名になった）。
//       見た目は G014（承認詳細）・G034（受け渡し済み詳細）・G017 にそろえた（写真の上のスタンプ、白いカード）。

import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { getApplication } from '../../../api/applications'
import PhotoSlider from '../../../components/PhotoSlider'
import { daysUntil, formatDateTime } from '../../../utils/date'
import { STORAGE_STATUS_LABELS } from '../../../utils/labels'
import './StudentApplyResultDetail.css'
import ScreenLayout from '../../../components/ScreenLayout'
import { formatFoundLocation } from '../../../utils/postOptions'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  applyList: '/mypage/applications', // G033 受け取り申請一覧（戻る先の履歴がないとき・仮）
  apply: (postId) => `/items/${postId}/apply`, // G018 受け取り申請
}

// 入出力項目4: 申請状況（写真の上のスタンプで表示する。G014・G034 と同じ形）
//   G015 で見るのは「承認待ち」「期限切れ」（G033 イベント2）。通知から開いたときは、ほかの状況も来ることがあるので、4つとも書いておく
//   色は設計書に記載なし（仮）
const STAMPS = {
  PENDING: { label: '承認待ち', className: 'pending' },
  APPROVED: { label: '承認済み', className: 'approved' },
  REJECTED: { label: '却下済み', className: 'rejected' },
  EXPIRED: { label: '期限切れ', className: 'expired' },
}

// 入出力項目12: 期限切れ案内メッセージ（文言は外部設計書 第3版 G015 のとおり）
const EXPIRED_MESSAGES = {
  canReapply: '受け取り期限が過ぎました。受け取りを希望する場合は、もう一度申請してください。',
  cannotReapply: 'この申請は期限切れとなっています。現在、この落とし物に対して再申請することはできません。',
}

// 保管期限を強調する日数（入出力項目11: 期限まで30日以内）
const DEADLINE_WARNING_DAYS = 30

// 時計の絵（期限切れ案内の左に出す）
function ClockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9"></circle>
      <polyline points="12 7 12 12 15.5 14"></polyline>
    </svg>
  )
}

export default function StudentApplyResultDetail() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams() // /mypage/applications/:id/result の申請ID

  // 取得結果。「どの ID の結果か」と一緒に持つ（id と違えば読み込み中）
  //   application: 申請（applicationStatus・canReapply など）、application.post: 申請した落とし物
  const [result, setResult] = useState({ id: null, application: null, error: '' })
  const loading = result.id !== id

  // イベント3で、確認した結果「再申請できない」と分かったときに true（ボタンを消して、案内を出す）
  const [reapplyBlocked, setReapplyBlocked] = useState(false)
  // イベント3の確認中（ボタンを「確認中…」にする）
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    let ignore = false // 古い取得の結果が、あとから届いても使わないための目印

    getApplication(id)
      .then((application) => {
        if (!ignore) setResult({ id, application, error: '' })
      })
      .catch((err) => {
        if (ignore) return
        // 文言は設計書に記載なし（仮）
        const error =
          err.message === 'NOT_FOUND'
            ? '申請が見つかりませんでした。'
            : '読み込めませんでした。時間をおいて、もう一度お試しください。'
        setResult({ id, application: null, error })
      })

    return () => {
      ignore = true
    }
  }, [id])

  // イベント1: 戻るボタン押下 → 遷移元の画面（G012 / G033）に戻る。
  // URL を直接開いたときなど、戻る先の履歴がないときは G033 へ（仮）
  const handleBack = () => {
    if (location.key === 'default') {
      navigate(ROUTES.applyList)
    } else {
      navigate(-1)
    }
  }

  const application = loading ? null : result.application
  const post = application?.post

  // イベント3: もう一度申請するボタン押下
  //   受け取り申請の禁止条件に当たらないかを、もう一度サーバーに確かめてから G018 へ。
  //   当たる場合は、再申請できない旨を出して、この画面に留まる
  const handleReapply = async () => {
    setChecking(true)
    try {
      const latest = await getApplication(id)
      if (latest.canReapply) {
        navigate(ROUTES.apply(latest.postId))
        return
      }
      setReapplyBlocked(true)
    } catch {
      // 確かめられなかったときも、念のため申請画面には進まない（仮）
      setReapplyBlocked(true)
    } finally {
      setChecking(false)
    }
  }

  // 読み込み中・見つからないときは、文言だけを表示する
  if (!application || !post) {
    return (
      <ScreenLayout softBackground title="申請結果の詳細" onBack={handleBack} background="gray">
        <p className="apply-result-message" role={loading ? undefined : 'alert'}>
          {loading ? '読み込み中…' : result.error || '申請が見つかりませんでした。'}
        </p>
      </ScreenLayout>
    )
  }

  const stamp = STAMPS[application.applicationStatus]
  const expired = application.applicationStatus === 'EXPIRED'

  // 管理者に非表示にされた投稿は、投稿内容（画像・落とし物名など）の代わりに、非表示にされている旨を出す（入出力項目4・5）
  //   期限切れ案内も、非表示の表示を優先する（入出力項目12）
  const hidden = Boolean(post.isHidden)

  // 入出力項目12・13: もう一度申請できるか（サーバーの判定。イベント3で「できない」と分かったら、それを優先）
  const canReapply = expired && !hidden && application.canReapply && !reapplyBlocked

  // 入出力項目11: 期限まで30日以内なら強調する（期限を過ぎていても強調）
  const deadlineDays = daysUntil(post.storageDeadline)
  const deadlineSoon = deadlineDays !== null && deadlineDays <= DEADLINE_WARNING_DAYS

  return (
    <ScreenLayout
      softBackground
      title="申請結果の詳細"
      onBack={handleBack}
      background="gray"
      footer={
        // 入出力項目13: もう一度申請する（期限切れで、再申請できるときだけ）
        canReapply && (
          <div className="apply-result-footer">
            <button type="button" className="apply-result-btn" onClick={handleReapply} disabled={checking}>
              {checking ? '確認中…' : 'もう一度申請する'}
            </button>
          </div>
        )
      }
    >
      <div className="apply-result-content">
        <section className="apply-result-card">
          {/* 入出力項目2・3: 画像（スワイプで切り替え）と画像位置表示。上に申請状況のスタンプを重ねる */}
          <PhotoSlider key={post.postId} images={hidden ? [] : post.postImageUrls} alt={hidden ? '' : post.itemName}>
            {stamp && <span className={`apply-result-stamp ${stamp.className}`}>{stamp.label}</span>}
          </PhotoSlider>

          <div className="apply-result-body">
            {hidden ? (
              <p className="apply-result-hidden-notice">この投稿は、管理者によって非表示にされています。</p>
            ) : (
              <>
                {/* 入出力項目5: 落とし物名 */}
                <h2 className="apply-result-item-name">{post.itemName}</h2>

                <dl className="apply-result-list">
                  {/* 入出力項目6: カテゴリー */}
                  <div className="apply-result-row">
                    <dt>カテゴリー</dt>
                    <dd>{post.itemCategory}</dd>
                  </div>
                  {/* 入出力項目7: 拾得日時 */}
                  <div className="apply-result-row">
                    <dt>拾得日時</dt>
                    <dd>{formatDateTime(post.foundAt)}</dd>
                  </div>
                  {/* 入出力項目8: 拾得場所 */}
                  <div className="apply-result-row">
                    <dt>拾得場所</dt>
                    <dd>{formatFoundLocation(post)}</dd>
                  </div>
                  {/* 入出力項目9: 保管場所。設計書は「ステータスと補足欄を併せて表示」だが、
                      G017 と同じく、ステータスだけを出す（12/1 のユーザーの判断に合わせた） */}
                  <div className="apply-result-row">
                    <dt>保管場所</dt>
                    <dd>
                      <span className={`apply-result-status ${post.itemStatus.toLowerCase()}`}>
                        {STORAGE_STATUS_LABELS[post.itemStatus]}
                      </span>
                    </dd>
                  </div>
                  {/* 入出力項目10: 特徴（未入力なら「特になし」） */}
                  <div className="apply-result-row">
                    <dt>特徴</dt>
                    <dd>{post.itemDescription || '特になし'}</dd>
                  </div>
                  {/* 入出力項目11: 保管期限（30日以内は強調） */}
                  <div className="apply-result-row">
                    <dt>保管期限</dt>
                    <dd className={deadlineSoon ? 'apply-result-deadline-soon' : undefined}>
                      {formatDateTime(post.storageDeadline)} まで
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </div>
        </section>

        {/* 入出力項目12: 期限切れ案内メッセージ（期限切れのときだけ。非表示の投稿では出さない） */}
        {expired && !hidden && (
          <div className={`apply-result-expired ${canReapply ? 'can-reapply' : ''}`} role={reapplyBlocked ? 'alert' : undefined}>
            <span className="apply-result-expired-icon">
              <ClockIcon />
            </span>
            <p className="apply-result-expired-text">
              {canReapply ? EXPIRED_MESSAGES.canReapply : EXPIRED_MESSAGES.cannotReapply}
            </p>
          </div>
        )}
      </div>
    </ScreenLayout>
  )
}
