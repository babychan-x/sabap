// 落とし物まわりのAPI。画面からは、この中の関数だけを呼ぶ（fetchを画面に直接書かない）。
// USE_MOCK = true の間は、サーバーに繋がず、mock/items.js のダミーデータを返す（切り替えは api/client.js）。
// バックエンドが出来たら、パスとJSONの形を、バックエンドと合わせて直す。
// 落とし物の項目名（postId・itemName など）と、DB の列との対応は mock/items.js の先頭に書いてある。
import { apiFetch, USE_MOCK, wait } from './client'
import { mockItems } from '../mock/items'
import { mockApplications } from '../mock/applications'
import { STORAGE_STATUS_LABELS } from '../utils/labels'

// モック用: 画面が仮データを書き換えてしまわないように、コピーを返す
// 12/17: 発見場所の詳細は空にする。詳細は投稿者本人と管理者だけが見られる情報で、本物のサーバーも、
//   投稿者以外には空文字で返すため（mock/items.js は他人の投稿。自分の投稿は mock/myPosts.js で、そちらは詳細が見える）
function copyItem(item) {
  return { ...item, locationDetail: '', postImageUrls: [...item.postImageUrls] }
}

// モック用: ログイン中の学生の、この落とし物への申請の状況（いちばん新しい申請）。申請がなければ null。
//   'PENDING'（承認待ち）/ 'APPROVED'（承認済み）/ 'REJECTED'（却下済み）/ 'EXPIRED'（期限切れ。値の名前は案）。
//   本物の API では、詳細（B-2）の返事に入れてもらう想定（項目名 myApplicationStatus は案。12/02）
export function findMyApplicationStatus(postId) {
  const mine = mockApplications
    .filter((a) => String(a.postId) === String(postId))
    .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt))
  return mine.length > 0 ? mine[0].applicationStatus : null
}

// モック用: 投稿ID で落とし物を探す（URL の :id は文字なので、文字にそろえて比べる）。申請・メッセージからも使う
export function findMockItem(postId) {
  const item = mockItems.find((it) => String(it.postId) === String(postId))
  return item ? copyItem(item) : null
}

// B-1 落とし物一覧・検索（G011, G016）
// GET /api/student/items?category=&keyword=（パスは内部設計書 第7章の仮）
// 返す値: 落とし物の配列（新着順）
export async function getItems({ keyword = '', category = '' } = {}) {
  if (USE_MOCK) {
    await wait(300)
    // モック: 落とし物名・カテゴリー・拾得場所・特徴に、キーワードを含むものを返す。
    // 本物の検索条件（どの項目を探すか）は設計書に書いていない（仮）。
    const word = keyword.trim().toLowerCase()
    return mockItems
      .filter((item) => !item.isHidden) // 管理者に非表示にされた投稿は出さない（第3.0版 G011・G016。本物ではサーバー側で外す想定。案）
      .filter((item) => !category || item.itemCategory === category)
      .filter((item) => {
        if (!word) return true // キーワードが空なら全件（仮）
        // 拾得場所は、号館・階数だけ探す。詳細は探さない（12/17。見せない詳細の中身が、検索の結果から分かってしまうため。本物と同じ）
        return [item.itemName, item.itemCategory, item.building, item.floor, item.itemDescription]
          .some((text) => text.toLowerCase().includes(word))
      })
      .sort((a, b) => b.foundAt.localeCompare(a.foundAt)) // 新着順（内部設計書 第9章）
      .map(copyItem)
  }

  // 空の keyword・category は、URL に付けない（api/client.js がやる）
  return apiFetch('/api/student/items', { query: { keyword, category } })
}

// B-2 落とし物詳細（G015, G017）
// GET /api/student/items/{id}（パスは内部設計書 第7章の仮）
// 失敗時の code: NOT_FOUND（その落とし物がない）
export async function getItem(postId) {
  if (USE_MOCK) {
    await wait(300)
    const item = findMockItem(postId)
    if (!item) throw new Error('NOT_FOUND')
    // 自分の申請の状況を付ける（G017 の「受け取り申請する」ボタンの条件。第3.0版）
    // isMyPost: 自分の投稿か（12/18。仮データの落とし物は、どれも他の人の投稿）
    return { ...item, myApplicationStatus: findMyApplicationStatus(postId), isMyPost: false }
  }

  return apiFetch(`/api/student/items/${encodeURIComponent(postId)}`)
}

// G021 の「現在の保管場所」は、画面の表示名（「学生厚生未到着」など）で渡ってくる。
// DB（lost_item_posts.item_status）には NOT_ARRIVED などのコードで入れるので、送る前にコードに直す（仮）
const ITEM_STATUS_CODES = Object.fromEntries(Object.entries(STORAGE_STATUS_LABELS).map(([code, label]) => [label, code]))

// B-3 落とし物の投稿（G022 の「投稿する」→ G023）
// POST /api/student/items（multipart。パスは内部設計書 第7章の仮）
// form: G021 から G022 に渡された入力内容（項目名は G021 の previousData のところ）
// 返す値（仮）: { postId }
// 失敗時: code は未定（画面は、どのエラーでも「投稿に失敗しました」を出す）
export async function createItem(form) {
  const itemStatus = ITEM_STATUS_CODES[form.itemStatus] ?? form.itemStatus

  if (USE_MOCK) {
    await wait(500)
    // モック: 送ったことにするだけ。ホーム（G011）や自分の投稿一覧（G027）の仮データには足さない。
    //   理由: 保管期限（storageDeadline）の決め方が設計書に無い（サーバーが決める想定）。期限が空の投稿を足すと、詳細画面の表示がおかしくなるため
    const postId = Math.max(0, ...mockItems.map((it) => it.postId)) + 1
    return { postId }
  }

  // 送る項目名は、DB の列が分かる名前（仮。バックエンドと合わせる）
  const body = new FormData()
  body.append('itemName', form.itemName)
  body.append('itemCategory', form.itemCategory)
  body.append('foundAt', form.foundAt)
  // 発見場所は、号館・階数・詳細の3つのまま送る（12/13。DB の building・floor・location_detail の列と同じ形）
  body.append('building', form.building)
  body.append('floor', form.floor)
  body.append('locationDetail', form.locationDetail ?? '')
  body.append('itemStatus', itemStatus)
  body.append('itemDescription', form.itemDescription ?? '')
  ;(form.postImageFiles ?? []).forEach((file) => body.append('postImages', file))
  return apiFetch('/api/student/items', { method: 'POST', body })
}
