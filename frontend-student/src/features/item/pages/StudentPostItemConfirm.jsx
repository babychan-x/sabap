import './StudentPostItemConfirm.css'

// G022 投稿確認画面（studentPostItemConfirm）
// 主なAPI（仮）: B-3 落とし物の投稿（createItem。api/items.js。「投稿する」で実行）
// 12/1: 見た目を、ホーム・マイページと同じ雰囲気にした（薄めの動く背景＋少し透けた白いカード）。
//       写真は、共通部品 PhotoSlider（G028 と同じスライダー）で出すようにした。表示項目・処理・遷移先は前と同じ。

import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import ScreenLayout from '../../../components/ScreenLayout'
import SoftBackground from '../../../components/SoftBackground'
import PhotoSlider from '../../../components/PhotoSlider'
import { createItem } from '../../../api/items'
import { formatFoundLocation } from '../../../utils/postOptions'

// 発見日時の表示形式を変更（2026-10-13T16:00 → 2026/10/13 16:00）
const formatDateTime = (dateTime) => {
  if (!dateTime) return '－'
  return dateTime.replace(/-/g, '/').replace('T', ' ')
}

export default function StudentPostItemConfirm() {
  const navigate = useNavigate()
  const location = useLocation()

  // G021から入力内容を受け取る
  const {
    // 項目名は G021 の previousData のところに書いてある（11/27 にそろえた）
    itemCategory: category = '',
    foundAt: foundDateTime = '',
    itemStatus: storageStatus = '',
    itemName = '',
    itemDescription: feature = '',
    // 写真のファイル（postImageFiles）は、下の「画像の表示用URLを生成」で location.state から直接使う
  } = location.state || {}

  // 画像プレビュー
  const [previewUrls, setPreviewUrls] = useState([])

  // エラーメッセージ
  const [errorMessage, setErrorMessage] = useState('')
  // 送信中は、ボタンを押せないようにする
  const [submitting, setSubmitting] = useState(false)

  // G021を経由せずにアクセスした場合
  useEffect(() => {
    if (!location.state) {
      navigate('/post', { replace: true })
    }
  }, [location.state, navigate])

  // 画像の表示用URLを生成
  useEffect(() => {
    const urls = (location.state?.postImageFiles || [])
      .slice(0, 4)
      .map((file) => URL.createObjectURL(file))

    setPreviewUrls(urls)

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [location.state])

  // G021へ戻る（入力内容を保持）
  // G021 から受け取った入力内容を、全部そのまま返す（11/27 修正）。
  //   前は7つの項目だけを返していたので、G021 の「建物」「階」「場所の詳しい説明」
  //   （今の項目名は building・floor・locationDetail。12/13）が、戻ったときに消えていた。
  const back = () => {
    navigate('/post', {
      replace: true,
      state: { ...location.state },
    })
  }

  // イベント2: 投稿する → G023
  // 入力内容と画像をサーバーへ送り（B-3）、登録できたときだけ G023 へ進む（11/28 に「試運転用」をやめてつないだ）
  const submitPost = async () => {
    if (submitting) return
    setErrorMessage('')
    setSubmitting(true)
    try {
      await createItem(location.state)
      // replace: 投稿完了のあとに「戻る」で、この確認画面（もう一度投稿できる画面）に戻らないようにする
      navigate('/post/complete', { replace: true })
    } catch {
      // イベント3: 送信または登録に失敗したら、この画面にとどまり、エラーメッセージを出す
      setErrorMessage('投稿に失敗しました。もう一度お試しください。')
      setSubmitting(false)
    }
  }

  if (!location.state) return null

  // 表示する項目（「項目名 | 内容」の行）
  const rows = [
    { id: 'category', label: 'カテゴリー', value: category || '－' },
    { id: 'foundDateTime', label: '発見日時', value: formatDateTime(foundDateTime) },
    // 発見場所は、号館・階数・詳細の3つをつなげて出す（12/13。前は号館と階数だけで、詳細は出ていなかった）
    { id: 'foundPlace', label: '拾得場所', value: formatFoundLocation(location.state) || '－' },
    { id: 'storageStatus', label: '保管場所', value: storageStatus || '－' },
    { id: 'feature', label: '特徴', value: feature.trim() || '特になし' },
  ]

  return (
    <ScreenLayout
      className="post-flow-layout"
      title="投稿内容の確認"
      onBack={back}
      backDisabled={submitting}
      steps={1}
      stepsLabel="投稿の手順"
      background="gray"
      contentClassName="post-confirm"
      // 背景のやわらかい色の丸（ホーム・マイページと同じ薄め。12/1）
      overlay={<SoftBackground light />}
      footer={
        <div className="post-confirm-footer">
          {/* 投稿失敗時のみ表示 */}
          {errorMessage && (
            <p className="post-confirm-error" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            id="submitPost"
            type="button"
            className="post-confirm-submit"
            onClick={submitPost}
            disabled={submitting}
          >
            {submitting ? '投稿中…' : '投稿する'}
          </button>
        </div>
      }
    >
      <article className="post-confirm-card">
        {/* 写真（左右にスワイプで切り替え） */}
        <div id="itemImage" className="post-confirm-photo">
          <PhotoSlider images={previewUrls} alt={itemName || '落とし物の写真'} />
        </div>

        <div className="post-confirm-body">
          {/* タイトル */}
          <h2 id="itemName" className="post-confirm-item-name">
            {itemName || '－'}
          </h2>

          {/* 投稿情報 */}
          <dl className="post-confirm-details">
            {rows.map((row) => (
              <div className="post-confirm-row" key={row.id}>
                <dt>{row.label}</dt>
                <dd id={row.id}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>
    </ScreenLayout>
  )
}
