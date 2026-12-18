import './StudentPostItem.css'

// G021 落とし物投稿（入力）画面（studentPostItem）
// 12/1: 見た目を、ホーム・マイページと同じ雰囲気にした（薄めの動く背景＋少し透けた白いカード）。
//       アイコンを lucide-react からインラインの svg に変えた。入力項目・チェック・遷移先は前と同じ。

import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import ScreenLayout from '../../../components/ScreenLayout'
import SoftBackground from '../../../components/SoftBackground'
import { BUILDING_FLOORS, CATEGORY_OPTIONS } from '../../../utils/postOptions'

// 号館と階数の選択肢（共通の一覧 utils/postOptions.js。G029 と同じもの。12/1）
const buildingFloors = BUILDING_FLOORS

const foundPlaceDetailMaxLength = 100

export default function StudentPostItem() {
  
const navigate = useNavigate()
const location = useLocation()
// 「投稿」タブから来たときだけ、画面が下からスライドして出てくる（12/1 追加）。
// ふつうは BottomNav.jsx が View Transitions で動かす。それが使えないブラウザのときだけ、BottomNav が state に slideUp を入れる。
// 最初に開いたときの値を覚えておく（下で目印を消しても、動きが途中で止まらないように）
const [slideUp] = useState(() => Boolean(location.state?.slideUp))
// 目印は読んだらすぐ消す（確認画面から「戻る」で来たときなどに、もう一度動かないように）
useEffect(() => {
  if (location.state?.slideUp) {
    navigate(location.pathname, { replace: true, state: null })
  }
}, [location.state, location.pathname, navigate])
const fileInputRef = useRef(null)
// スクロールする中身（エラーのときに一番上へ戻すため。12/1）
const contentRef = useRef(null)

// G022から戻ってきた場合の入力内容
// 渡す項目名は、DB の列が分かる名前にそろえた（11/27。mock/items.js と同じ名前）:
//   itemCategory（category）・foundAt（found_at）・itemStatus（item_status）
//   itemName（item_name）・itemDescription（description）・postImageFiles（post_images に入れる写真のファイル）
//   building（building）・floor（floor）・locationDetail（location_detail）= 発見場所の号館・階数・詳細
//   （12/13: DB の変更に合わせて、前の foundLocation（号館と階数をくっつけた1つの文字）と foundBuilding・foundFloor・foundPlaceDetail を、この3つにまとめた）
const previousData = location.state || {}

// 入力内容
const [category, setCategory] = useState(
  previousData.itemCategory || ''
)

const [foundDateTime, setFoundDateTime] = useState(
  previousData.foundAt || ''
)

const [foundBuilding, setFoundBuilding] = useState(previousData.building ?? '')
const [foundFloor, setFoundFloor] = useState(previousData.floor ?? '')
const [foundPlaceDetail, setFoundPlaceDetail] = useState(previousData.locationDetail ?? '')

const floorOptions = Object.hasOwn(buildingFloors, foundBuilding)
  ? buildingFloors[foundBuilding]
  : []

const [storageStatus, setStorageStatus] = useState(
  previousData.itemStatus || ''
)

const [itemName, setItemName] = useState(
  previousData.itemName || ''
)

const [feature, setFeature] = useState(
  previousData.itemDescription || ''
)

const [images, setImages] = useState(
  previousData.postImageFiles || []
)


  // エラーメッセージ
  const [errorMessage, setErrorMessage] = useState('')

  // 画像プレビューURLを管理
  const [previewUrls, setPreviewUrls] = useState([])

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file))
    setPreviewUrls(urls)

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [images])

  // G011へ戻る
  const back = () => {
    navigate('/home')
  }

  // 画像追加
  const handleImageChange = (e) => {
    const selectedFiles = Array.from(e.target.files || [])

    if (images.length + selectedFiles.length > 4) {
      setErrorMessage('写真は最大4枚まで添付できます。')
      e.target.value = ''
      return
    }

    const validFiles = selectedFiles.filter((file) =>
      file.type.startsWith('image/')
    )

    if (validFiles.length !== selectedFiles.length) {
      setErrorMessage('画像ファイルを選択してください。')
      e.target.value = ''
      return
    }

    setImages((prev) => [...prev, ...validFiles])
    setErrorMessage('')
    e.target.value = ''
  }

  // 画像削除
  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  // 確認画面へ
  const confirm = (e) => {
    e.preventDefault()

    // 必須項目チェック
    if (
      !category ||
      !foundDateTime ||
      !foundBuilding ||
      !foundFloor ||
      !storageStatus ||
      !itemName.trim() ||
      images.length === 0
    ) {
      setErrorMessage('必須項目をすべて入力してください。')
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (!floorOptions.includes(foundFloor)) {
      setErrorMessage('選択した号館に対応する階数を選択してください。')
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    // 文字数チェック
    if (foundPlaceDetail.length > foundPlaceDetailMaxLength) {
      setErrorMessage(`発見場所の詳細は${foundPlaceDetailMaxLength}文字以内で入力してください。`)
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (itemName.length > 50) {
      setErrorMessage('タイトルは50文字以内で入力してください。')
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (feature.length > 200) {
      setErrorMessage('特徴の説明は200文字以内で入力してください。')
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setErrorMessage('')

    // G022で入力内容を表示するために渡す
    navigate('/post/confirm', {
      state: {
        itemCategory: category,
        foundAt: foundDateTime,
        // 発見場所は、くっつけずに3つのまま渡す（12/13。DB の3つの列と同じ形）
        building: foundBuilding,
        floor: foundFloor,
        locationDetail: foundPlaceDetail.trim(),
        itemStatus: storageStatus,
        itemName,
        itemDescription: feature,
        // Fileは画面遷移時に渡す（リロードで消える）
        postImageFiles: images,
      },
    })
  }

  return (
    <ScreenLayout
      // post-item-layout: 下のタブの「投稿」から来たときの動き（BottomNav.jsx）が、この画面の表示を待つための目印
      className={`post-item-layout post-flow-layout ${slideUp ? 'slide-up-enter' : ''}`}
      title="落とし物を投稿する"
      onBack={back}
      steps={0}
      stepsLabel="投稿の手順"
      background="gray"
      contentClassName="post-item"
      contentRef={contentRef}
      // 背景のやわらかい色の丸（ホーム・マイページと同じ薄め。12/1）
      overlay={<SoftBackground light />}
    >
      <form className="post-item-form" onSubmit={confirm} noValidate>

        {/* エラーメッセージ（まとめて1つ） */}
        {errorMessage && (
          <p className="post-item-error" role="alert">
            {errorMessage}
          </p>
        )}

        {/* ---------- 基本情報 ---------- */}
        <section className="post-item-card" aria-labelledby="post-item-basic">
          <h2 id="post-item-basic" className="post-item-card-title">基本情報</h2>

          {/* カテゴリー */}
          <div className="post-item-field">
            <label htmlFor="category" className="post-item-label">
              <span className="post-item-badge required">必須</span>
              カテゴリー
            </label>
            <select
              id="category"
              className="post-item-input post-item-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">選択してください</option>
              {/* 選択肢は共通の一覧（utils/postOptions.js。G029 と同じ）。12/1 */}
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {/* 発見日時 */}
          <div className="post-item-field">
            <label htmlFor="foundDateTime" className="post-item-label">
              <span className="post-item-badge required">必須</span>
              発見日時
            </label>
            {/* 12/18: 枠（div）の中に、枠なしの日時入力欄を入れる形にした（G029 投稿編集と同じ）。
                前は入力欄そのものに枠を付けていて、ブラウザによって日時の表示がずれて変な形になっていた */}
            <div className="post-item-datetime-wrapper">
              <input
                id="foundDateTime"
                type="datetime-local"
                className="post-item-datetime"
                value={foundDateTime}
                onChange={(e) => setFoundDateTime(e.target.value)}
              />
            </div>
          </div>

          {/* 発見場所（号館・階数は横に並べる） */}
          <div className="post-item-row">
            <div className="post-item-field">
              <label htmlFor="foundBuilding" className="post-item-label">
                <span className="post-item-badge required">必須</span>
                号館
              </label>
              <select
                id="foundBuilding"
                className="post-item-input post-item-select"
                required
                value={foundBuilding}
                onChange={(e) => {
                  setFoundBuilding(e.target.value)
                  setFoundFloor('')
                }}
              >
                <option value="">選択</option>
                {Object.keys(buildingFloors).map((building) => (
                  <option key={building} value={building}>{building}</option>
                ))}
              </select>
            </div>

            <div className="post-item-field">
              <label htmlFor="foundFloor" className="post-item-label">
                <span className="post-item-badge required">必須</span>
                階数
              </label>
              <select
                id="foundFloor"
                className="post-item-input post-item-select"
                required
                disabled={floorOptions.length === 0}
                value={foundFloor}
                onChange={(e) => setFoundFloor(e.target.value)}
              >
                <option value="">
                  {floorOptions.length > 0 ? '選択' : '号館を先に'}
                </option>
                {floorOptions.map((floor) => (
                  <option key={floor} value={floor}>{floor}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 発見場所の詳細 */}
          <div className="post-item-field">
            <label htmlFor="foundPlaceDetail" className="post-item-label">
              <span className="post-item-badge optional">任意</span>
              発見場所の詳細
              <span id="foundPlaceDetailCount" className="post-item-count">
                {foundPlaceDetail.length} / {foundPlaceDetailMaxLength}
              </span>
            </label>
            <textarea
              id="foundPlaceDetail"
              className="post-item-input post-item-textarea post-item-textarea-short"
              placeholder="例：1304教室の窓側の机の下"
              value={foundPlaceDetail}
              maxLength={foundPlaceDetailMaxLength}
              aria-describedby="foundPlaceDetailCount foundPlaceDetailNote"
              onChange={(e) => setFoundPlaceDetail(e.target.value)}
            />
            <p id="foundPlaceDetailNote" className="post-item-note">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              発見場所の詳細は他の学生には公開されません。管理者が受け取り申請の確認に使用します。
            </p>
          </div>

          {/* 現在の保管場所 */}
          <div className="post-item-field">
            <label htmlFor="storageStatus" className="post-item-label">
              <span className="post-item-badge required">必須</span>
              現在の保管場所
            </label>
            <select
              id="storageStatus"
              className="post-item-input post-item-select"
              value={storageStatus}
              onChange={(e) => setStorageStatus(e.target.value)}
            >
              <option value="">選択してください</option>
              <option value="学生厚生未到着">学生厚生未到着</option>
              <option value="学生厚生到着済み">学生厚生到着済み</option>
            </select>
          </div>
        </section>

        {/* ---------- 落とし物の情報 ---------- */}
        <section className="post-item-card" aria-labelledby="post-item-info">
          <h2 id="post-item-info" className="post-item-card-title">落とし物の情報</h2>

          {/* タイトル */}
          <div className="post-item-field">
            <label htmlFor="itemName" className="post-item-label">
              <span className="post-item-badge required">必須</span>
              タイトル
              <span className="post-item-count">{itemName.length} / 50</span>
            </label>
            <input
              id="itemName"
              type="text"
              className="post-item-input"
              placeholder="例：黒い長財布"
              value={itemName}
              maxLength={50}
              onChange={(e) => setItemName(e.target.value)}
            />
          </div>

          {/* 特徴の説明 */}
          <div className="post-item-field">
            <label htmlFor="feature" className="post-item-label">
              <span className="post-item-badge optional">任意</span>
              特徴の説明
              <span className="post-item-count">{feature.length} / 200</span>
            </label>
            <textarea
              id="feature"
              className="post-item-input post-item-textarea"
              placeholder="落とし物の特徴や状態などを記入してください"
              value={feature}
              maxLength={200}
              onChange={(e) => setFeature(e.target.value)}
            />
          </div>

          {/* 写真 */}
          <div className="post-item-field">
            <p className="post-item-label">
              <span className="post-item-badge required">必須</span>
              写真
              <span className="post-item-count">{images.length} / 4枚</span>
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="post-item-file-input"
              onChange={handleImageChange}
              aria-label="写真を選ぶ"
            />

            {/* 選んだ写真と「追加」の枠を、横に並べる */}
            <div className="post-item-photos">
              {previewUrls.map((url, index) => (
                <div className="post-item-photo" key={url}>
                  <img src={url} alt={`添付画像${index + 1}`} />
                  <button
                    type="button"
                    className="post-item-photo-remove"
                    onClick={() => removeImage(index)}
                    aria-label={`画像${index + 1}を削除`}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              ))}

              {images.length < 4 && (
                <button
                  type="button"
                  className="post-item-photo-add"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  <span>追加</span>
                </button>
              )}
            </div>
            <p className="post-item-note">写真は1〜4枚まで添付できます。</p>
          </div>
        </section>

        {/* 確認画面へ */}
        <button type="submit" className="post-item-submit">
          確認画面へ
        </button>
      </form>
    </ScreenLayout>
  )
}
