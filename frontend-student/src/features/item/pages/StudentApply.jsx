// G018 受け取り申請画面（studentApply）
// 主なAPI（仮）: なし（申請の登録は G019 で行う）
// 置き場所: src/features/item/pages/StudentApply.jsx（App.jsx: /items/:id/apply）
// 見た目は G029（StudentMyPostEdit）の入力欄・写真の追加に合わせている。
//
// 【G019（申請確認画面）との受け渡し】
//   「確認画面へ」を押すと、入力内容を router の state（form）に入れて G019 へ移る。
//     form = { lostDetail: '落としたときの詳細', itemFeatures: '落とし物の特徴',
//              applicationReason: '上の2つを見出し付きでまとめた申請理由（G019 で送る）',
//              applicationImages: [{ key, url（表示用URL）, file（写真のファイル） }] }
//     （項目名は mock/applications.js と同じ考え方。DB は applications.reason と application_images）
//
// 【12/1 変更】「申請理由」（1つの入力欄）を、「落としたときの詳細」「落としたものの特徴」の2つの入力欄に分けた。
// 【12/02 変更】外部設計書 第3.0版の G018 が、ちょうどこの2つの欄（applyDetail・applyFeature）になったので、原文に合わせた:
//   「落としたときの詳細」必須・200字以下・薄い文字「場所や日時など」／「落とし物の特徴」必須・400字以下（色、形、入っていた物など）。
//   送るときは、今までどおり2つを見出し付きで1つの文章にまとめて「申請理由」として送る（DB は applications.reason の1列。
//   2つの列に分けるかはバックエンドと相談。仮）。入力欄の項目名（lostDetail・itemFeatures）は、G019 と合わせてそのままにした。
//   G019 の「戻る」では、その form を次のように G018 に返すと、入力内容が残る（設計書どおり）。
//     navigate(`/items/${id}/apply`, { state: { form }, replace: true })
//   replace: true にするのは、G018 の「戻る」（ひとつ前の画面 = G017 に戻る）が正しく動くようにするため。

import { useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import './StudentApply.css'
import ScreenLayout from '../../../components/ScreenLayout'

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ---------------------------------------------------------------
const ROUTES = {
  detail: (postId) => `/items/${postId}`, // G017 落とし物詳細
  confirm: (postId) => `/items/${postId}/apply/confirm`, // G019 申請確認
}

// 入力の決まり（外部設計書 第3.0版 G018: 2つの欄は必須、文字数は欄ごと。写真は任意・最大4枚）
const MAX_PHOTOS = 4

// 2つの欄（見出しは、まとめた申請理由の中でも使う）
const FIELDS = [
  {
    key: 'lostDetail', // 設計書の項目ID: applyDetail（項番3）
    label: '落としたときの詳細',
    maxLength: 200, // 設計書: 200以下
    placeholder: '場所や日時など', // 設計書: 入力欄には薄い文字で「場所や日時など」と表示する
    emptyError: '落としたときの詳細を入力してください。', // 文言は設計書に記載なし（仮）
  },
  {
    key: 'itemFeatures', // 設計書の項目ID: applyFeature（項番4）
    label: '落とし物の特徴',
    maxLength: 400, // 設計書: 400以下
    placeholder: '色、形、入っていた物など', // 設計書の説明「落とし物の特徴（色、形、入っていた物など）」から（薄い文字の指定はない。仮）
    emptyError: '落とし物の特徴を入力してください。', // 文言は設計書に記載なし（仮）
  },
]

const EMPTY_FORM = { lostDetail: '', itemFeatures: '', applicationReason: '', applicationImages: [] }

// 2つの欄を、見出し付きの1つの申請理由にまとめる（送るときと、管理者が読むときのため）
function buildApplicationReason(form) {
  return FIELDS.map((f) => `【${f.label}】\n${form[f.key].trim()}`).join('\n\n')
}

export default function StudentApply() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams() // /items/:id/apply の落とし物ID
  const fileInputRef = useRef(null)

  // 入力内容。G019 から戻ってきたときは、そのとき入力していた内容（location.state.form）を使う
  const [form, setForm] = useState(() => location.state?.form ?? EMPTY_FORM)
  // 入力欄ごとのエラー（{ lostDetail: '…', itemFeatures: '…' }）
  const [errors, setErrors] = useState({})

  // 入力欄を書き換えたとき：値を更新して、その欄のエラーを消す
  const handleFieldChange = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  // イベント2: 写真追加（最大4枚まで。4枚あるときは追加ボタン自体を出さない）
  const handleAddPhotos = (e) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = '' // 同じ写真をもう一度選べるようにする
    const room = MAX_PHOTOS - form.applicationImages.length
    if (files.length === 0 || room <= 0) return

    const added = files.slice(0, room).map((file) => ({
      key: `${file.name}-${file.lastModified}-${Math.random()}`,
      url: URL.createObjectURL(file), // 画面に表示するための一時的なURL
      file,
    }))
    setForm((prev) => ({ ...prev, applicationImages: [...prev.applicationImages, ...added] }))
  }

  // 写真を外したとき（設計書に記載なし。第12章 16 の案で「×」で外せるようにした）
  const handleRemovePhoto = (key) => {
    setForm((prev) => ({ ...prev, applicationImages: prev.applicationImages.filter((p) => p.key !== key) }))
  }

  // イベント1: 戻るボタン押下 → 入力内容を破棄して、G017（落とし物詳細）に戻る。
  // ひとつ前の画面（G017）に戻る。URL を直接開いたときなど、戻る先がないときは G017 を開く。
  const handleBack = () => {
    if (location.key === 'default') {
      navigate(ROUTES.detail(id), { replace: true })
    } else {
      navigate(-1)
    }
  }

  // イベント3: 確認画面へ → 未入力の欄があればエラーを出してとどまる。問題なければ G019 へ
  const handleSubmit = (e) => {
    e.preventDefault()
    const nextErrors = {}
    FIELDS.forEach((f) => {
      if (form[f.key].trim() === '') nextErrors[f.key] = f.emptyError
    })
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    // 2つの欄を1つの申請理由にまとめて、G019 に渡す
    navigate(ROUTES.confirm(id), { state: { form: { ...form, applicationReason: buildApplicationReason(form) } } })
  }

  return (
    <ScreenLayout softBackground
      title="受け取り申請をする"
      onBack={handleBack}
      steps={0}
      stepsLabel="申請の手順"
      footer={
        <div className="apply-footer">
          {/* 送信ボタンは下に固定するため、フォームの外にある。form="…" でフォームとつなぐ */}
          <button type="submit" form="apply-form" className="apply-submit-btn">
            確認画面へ
          </button>
        </div>
      }
    >
      <form id="apply-form" className="apply-form" onSubmit={handleSubmit} noValidate>
        <div className="apply-content">
          {/* 入出力項目3・4: 落としたときの詳細・落とし物の特徴（どちらも必須。第3.0版） */}
          {FIELDS.map((f) => (
            <div className="apply-field" key={f.key}>
              <div className="apply-label-row">
                <span className="apply-badge required">必須</span>
                <label className="apply-label" htmlFor={`apply-${f.key}`}>
                  {f.label}
                </label>
                <span className="apply-counter">
                  {form[f.key].length}/{f.maxLength}
                </span>
              </div>
              <div className={`apply-input-wrapper ${errors[f.key] ? 'has-error' : ''}`}>
                <textarea
                  id={`apply-${f.key}`}
                  className="apply-textarea"
                  placeholder={f.placeholder}
                  maxLength={f.maxLength}
                  value={form[f.key]}
                  onChange={handleFieldChange(f.key)}
                  aria-invalid={errors[f.key] ? true : undefined}
                  aria-describedby={errors[f.key] ? `apply-${f.key}-error` : undefined}
                />
              </div>
              {/* 入出力項目6: エラーメッセージ（未入力のとき） */}
              {errors[f.key] && (
                <p id={`apply-${f.key}-error`} className="apply-error" role="alert">
                  {errors[f.key]}
                </p>
              )}
            </div>
          ))}

          {/* 入出力項目5: 写真（任意・最大4枚。追加した写真は一覧で表示） */}
          <div className="apply-field">
            <div className="apply-label-row">
              <span className="apply-badge optional">任意</span>
              <span className="apply-label" id="apply-photo-label">
                写真（所持していたときの写真など）
              </span>
              <span className="apply-counter">
                {form.applicationImages.length}/{MAX_PHOTOS}枚
              </span>
            </div>
            <div className="apply-photos" role="group" aria-labelledby="apply-photo-label">
              {form.applicationImages.map((photo, index) => (
                <div className="apply-photo" key={photo.key}>
                  <img src={photo.url} alt={`写真${index + 1}`} className="apply-photo-img" />
                  <button
                    type="button"
                    className="apply-photo-remove"
                    onClick={() => handleRemovePhoto(photo.key)}
                    aria-label={`写真${index + 1}を外す`}
                  >
                    ×
                  </button>
                </div>
              ))}

              {form.applicationImages.length < MAX_PHOTOS && (
                <button type="button" className="apply-add-photo" onClick={() => fileInputRef.current?.click()}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M9 3 7.17 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.17L15 3H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                  </svg>
                  <span>
                    写真を追加する
                    <br />
                    （最大{MAX_PHOTOS}枚まで）
                  </span>
                </button>
              )}
            </div>
            {/* 端末の写真選択画面を開くための、見えない入力欄 */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="apply-file-input"
              onChange={handleAddPhotos}
            />
          </div>
        </div>

      </form>
    </ScreenLayout>
  )
}
