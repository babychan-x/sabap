import { apiFetch, USE_MOCK, wait } from './client'

const samplePhoto = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=240&q=80`

// G060 の表示確認用データ（仮）。既読状態と公開状態は別々に持つ。
// 12/13: 項目名を DB の列が分かる名前にそろえた（学生用 mock/items.js と同じ名前。名前は仮。API の JSON はバックエンドと合わせる）:
//   postId           投稿ID                        ← lost_item_posts.post_id（前は id）
//   itemName         落とし物名                    ← lost_item_posts.item_name（前は name）
//   itemCategory     カテゴリー                    ← lost_item_posts.category（前は category）
//   foundAt          拾得日時（ISO形式の文字列）   ← lost_item_posts.found_at（前は foundDateTime。表示用の文字だった）
//   building・floor・locationDetail  発見場所の号館・階数・詳細 ← lost_item_posts.building・floor・location_detail
//   itemStatus       保管場所ステータス（NOT_ARRIVED など） ← lost_item_posts.item_status（前は storageStatus。日本語だった）
//   itemDescription  特徴（未入力は空文字）        ← lost_item_posts.description（前は feature）
//   storageDeadline  保管期限（ISO形式の文字列）   ← ※ DB に列が無い（要確認。学生用と同じ）
//   postImageUrls    写真のURLの配列               ← post_images.image_path（前は一覧が imageUrl、詳細が photos）
//   isHidden         非表示にされた投稿か          ← lost_item_posts.is_public の逆
//   isRead           管理者が詳細を見たか          ← ※ DB に列が無い（要確認）
const mockPosts = [
  { postId: 1, itemName: '黒い折り畳み財布', itemCategory: '財布', foundAt: '2026-10-13T16:00:00', building: '1号館', floor: '1階', locationDetail: '', storageDeadline: '2027-10-12T23:59:00', postImageUrls: [samplePhoto('1579014134953-1580d7f123f3')], isRead: false, isHidden: false },
  { postId: 2, itemName: '眼鏡', itemCategory: '生活用品', foundAt: '2026-10-12T18:00:00', building: '4号館', floor: '1階', locationDetail: '', storageDeadline: '2027-10-11T23:59:00', postImageUrls: [samplePhoto('1648364210384-1d843fe77c29')], isRead: false, isHidden: false },
  { postId: 3, itemName: 'iPhone（白）', itemCategory: '電子機器', foundAt: '2026-10-12T14:00:00', building: '2号館', floor: '1階', locationDetail: '', storageDeadline: '2027-10-11T23:59:00', postImageUrls: [samplePhoto('1736173155811-e8142fd553ee')], isRead: false, isHidden: false },
  { postId: 4, itemName: 'ピンクポーチ', itemCategory: '収納', foundAt: '2026-10-13T13:00:00', building: 'その他', floor: 'その他', locationDetail: '食堂', storageDeadline: '2027-10-12T23:59:00', postImageUrls: [], isRead: false, isHidden: false },
  { postId: 5, itemName: 'グレーのマフラー', itemCategory: '衣類', foundAt: '2026-08-11T19:00:00', building: '5号館', floor: '1階', locationDetail: '', storageDeadline: '2027-08-10T23:59:00', postImageUrls: [samplePhoto('1706960784129-82c983b6d8e5')], isRead: false, isHidden: false },
  { postId: 6, itemName: '青の水筒', itemCategory: '生活用品', foundAt: '2026-09-04T16:00:00', building: 'その他', floor: 'その他', locationDetail: '体育館', storageDeadline: '2027-09-03T23:59:00', postImageUrls: [samplePhoto('1568395216634-ab1b1e848751')], isRead: true, isHidden: false },
  { postId: 7, itemName: '青色のハンカチ', itemCategory: '雑貨', foundAt: '2026-08-10T18:00:00', building: '3号館', floor: '1階', locationDetail: '', storageDeadline: '2027-08-09T23:59:00', postImageUrls: [], isRead: true, isHidden: false },
  { postId: 8, itemName: '水筒（ピンク）', itemCategory: '生活用品', foundAt: '2026-07-27T13:00:00', building: 'その他', floor: 'その他', locationDetail: '食堂', storageDeadline: '2027-07-26T23:59:00', postImageUrls: [], isRead: true, isHidden: false },
  { postId: 9, itemName: '腕時計（シルバー）', itemCategory: '装飾品', foundAt: '2026-11-30T10:20:00', building: '4号館', floor: '1階', locationDetail: '', storageDeadline: '2027-11-29T23:59:00', postImageUrls: [samplePhoto('1761078523947-29a103884945')], isRead: false, isHidden: true },
  { postId: 10, itemName: '折りたたみ傘（黒）', itemCategory: '傘', foundAt: '2026-09-12T13:00:00', building: 'その他', floor: 'その他', locationDetail: '体育館', storageDeadline: '2027-09-11T23:59:00', postImageUrls: [samplePhoto('1514882651048-f09572b0233e')], isRead: true, isHidden: true },
]

// M-1（仮）。URL と返却データの形はバックエンド実装時に確認する。
export async function getPosts(hidden) {
  if (USE_MOCK) {
    await wait(200)
    return mockPosts.filter((post) => post.isHidden === hidden)
  }
  return apiFetch('/api/admin/items', { query: { hidden } })
}

function findMockPost(id) {
  return mockPosts.find((post) => String(post.postId) === id)
}

// M-2（仮）。詳細でも一覧と同じ投稿を参照する。
export async function getPostDetail(id) {
  if (!USE_MOCK) return apiFetch(`/api/admin/items/${encodeURIComponent(id)}`)

  await wait(200)
  const post = findMockPost(id)
  if (!post) throw new Error('NOT_FOUND')

  // 詳細では大きい写真にする（仮の写真の幅を変えるだけ）
  const postImageUrls = post.postImageUrls.map((url) => url.replace('w=240', 'w=720'))
  // 仮の写真を異なる比率で切り抜き、複数枚の切り替えを確認できるようにする。
  if (post.postId === 5) postImageUrls.push(`${postImageUrls[0]}&h=720`, `${postImageUrls[0]}&h=400`)

  return {
    ...post,
    postImageUrls,
    itemStatus: 'ARRIVED',
    itemDescription: post.postId === 5 ? '淡い色のチェック柄のマフラーです。' : '',
  }
}

// 詳細を表示した投稿の既読状態を G060 のモックに反映する。
export function markPostAsRead(id) {
  if (!USE_MOCK) return
  const post = findMockPost(id)
  if (post) post.isRead = true
}

// M-3 / M-4。公開状態だけを更新し、申請・保管・受け渡しには連動させない。
// 本物: POST /api/admin/items/{id}/hide か /unhide（12/14 バックエンド作成）。
//   すでにその状態なら VISIBILITY_ALREADY_UPDATED（モックと同じ）
export async function updatePostVisibility(id, hidden) {
  if (!USE_MOCK) {
    await apiFetch(`/api/admin/items/${encodeURIComponent(id)}/${hidden ? 'hide' : 'unhide'}`, { method: 'POST' })
    return
  }

  await wait(200)
  const post = findMockPost(id)
  if (!post) throw new Error('NOT_FOUND')
  if (post.isHidden === hidden) throw new Error('VISIBILITY_ALREADY_UPDATED')
  post.isHidden = hidden
}
