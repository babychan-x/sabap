// 写真を選ぶ欄（選んだ写真と「追加」の枠を、4つまで横に並べる）。12/18 共通部品にした。
// 見た目は G021（落とし物投稿 StudentPostItem）の写真の欄と同じ。G018（受け取り申請）で使う。
//
// props:
//   photos   : いま選んでいる写真 [{ key, url（表示用URL） }]
//   max      : 最大の枚数（例: 4）
//   onAdd    : 写真を選んだときに呼ぶ。選んだファイルの配列（File[]）を渡す
//   onRemove : 写真の「×」を押したときに呼ぶ。その写真の key を渡す
//   labelledBy: 見出しの id（読み上げ用。任意）
import { useRef } from 'react'
import './PhotoPicker.css'

export default function PhotoPicker({ photos, max, onAdd, onRemove, labelledBy }) {
  const fileInputRef = useRef(null)

  const handleChange = (e) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = '' // 同じ写真をもう一度選べるようにする
    if (files.length > 0) onAdd(files)
  }

  return (
    <>
      {/* 端末の写真選択画面を開くための、見えない入力欄 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="photo-picker-file-input"
        onChange={handleChange}
        aria-label="写真を選ぶ"
      />

      <div className="photo-picker" role="group" aria-labelledby={labelledBy}>
        {photos.map((photo, index) => (
          <div className="photo-picker-photo" key={photo.key}>
            <img src={photo.url} alt={`写真${index + 1}`} />
            <button
              type="button"
              className="photo-picker-remove"
              onClick={() => onRemove(photo.key)}
              aria-label={`写真${index + 1}を外す`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        ))}

        {/* 最大の枚数まで選んだら、「追加」の枠は出さない */}
        {photos.length < max && (
          <button type="button" className="photo-picker-add" onClick={() => fileInputRef.current?.click()}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <span>追加</span>
          </button>
        )}
      </div>
    </>
  )
}
