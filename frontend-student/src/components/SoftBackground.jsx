import './SoftBackground.css'

// やわらかい色の背景（12/1 作成）。ぼかした青い色の丸を3つ、ゆっくり動かす飾り。
// G001 ログイン画面の背景と同じ値。ログイン前の画面（AuthLayout）とホーム（G011）で使う。
//
// 使い方: 親の要素に position: relative（または absolute）を付けて、その中に置く。
//   <SoftBackground />
// 親いっぱいに広がり、押す操作のじゃまはしない（pointer-events: none）。
// 中身より後ろに出したいときは、親に isolation: isolate を付け、この部品に z-index: -1 が効くようにする
// （AuthLayout・ホームはそうしている）。
//
// light を付けると、色を少し薄くする（12/1。ホーム・マイページで使う）: <SoftBackground light />
export default function SoftBackground({ light = false }) {
  return (
    <div className={`soft-bg ${light ? 'light' : ''}`} aria-hidden="true">
      <span className="soft-bg-blob soft-bg-blob--a" />
      <span className="soft-bg-blob soft-bg-blob--b" />
      <span className="soft-bg-blob soft-bg-blob--c" />
    </div>
  )
}
