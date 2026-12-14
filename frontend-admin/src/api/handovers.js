import { apiFetch, USE_MOCK, wait } from './client'
import { formatFoundLocation } from '../utils/location'

// K-1 の表示確認用データ（仮）。写真は既存のモックで使っているサンプル。
// 12/13: 項目名を DB の列が分かる名前にそろえた（名前は仮。API の JSON はバックエンドと合わせる）:
//   handoverId  受け渡しID（G054 の URL /handovers/:id に使う） ← handovers.handover_id（前は id）
//   postId      投稿ID ← lost_item_posts.post_id（handovers → applications.post_id でたどる）
//   落とし物の項目（itemName・itemCategory・foundAt・building・floor・locationDetail・storageDeadline・postImageUrls）は api/posts.js と同じ
//   isRead      管理者が詳細を見たか ← ※ DB に列が無い（要確認）
const samplePhoto = (id, width = 240) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`
const mockHandovers = {
  before: [
    { handoverId: 1, postId: 1, itemName: '黒い折り畳み財布', itemCategory: '財布', foundAt: '2026-10-13T16:00:00', building: '1号館', floor: '1階', locationDetail: '', storageDeadline: '2027-10-12T23:59:00', isRead: false, postImageUrls: [samplePhoto('1579014134953-1580d7f123f3')] },
    { handoverId: 2, postId: 2, itemName: '眼鏡', itemCategory: '生活用品', foundAt: '2026-10-12T18:00:00', building: '4号館', floor: '1階', locationDetail: '', storageDeadline: '2027-10-11T23:59:00', isRead: false, postImageUrls: [samplePhoto('1648364210384-1d843fe77c29')] },
    { handoverId: 3, postId: 3, itemName: 'ピンクポーチ', itemCategory: '収納', foundAt: '2026-10-13T13:00:00', building: 'その他', floor: 'その他', locationDetail: '食堂', storageDeadline: '2027-10-12T23:59:00', isRead: false, postImageUrls: [] },
    { handoverId: 4, postId: 4, itemName: '黒い布マスク', itemCategory: 'マスク', foundAt: '2026-09-12T14:00:00', building: '4号館', floor: '1階', locationDetail: '', storageDeadline: '2027-09-11T23:59:00', isRead: true, postImageUrls: [] },
    { handoverId: 5, postId: 5, itemName: 'ボールペン三本', itemCategory: '筆記具', foundAt: '2026-09-04T16:00:00', building: '1号館', floor: '1階', locationDetail: '', storageDeadline: '2027-09-03T23:59:00', isRead: true, postImageUrls: [samplePhoto('1601311911926-dbdae16e54c9')] },
    { handoverId: 6, postId: 6, itemName: '折りたたみ傘（黒）', itemCategory: '傘', foundAt: '2026-08-11T19:00:00', building: '5号館', floor: '1階', locationDetail: '', storageDeadline: '2027-08-10T23:59:00', isRead: true, postImageUrls: [samplePhoto('1514882651048-f09572b0233e')] },
    { handoverId: 7, postId: 7, itemName: 'シュシュ二個', itemCategory: '雑貨', foundAt: '2026-08-10T18:00:00', building: '3号館', floor: '1階', locationDetail: '', storageDeadline: '2027-08-09T23:59:00', isRead: true, postImageUrls: [] },
    { handoverId: 8, postId: 8, itemName: 'ベージュの小銭入れ', itemCategory: '財布', foundAt: '2026-07-27T13:00:00', building: 'その他', floor: 'その他', locationDetail: '食堂', storageDeadline: '2027-07-26T23:59:00', isRead: true, postImageUrls: [] },
  ],
  done: [
    { handoverId: 9, postId: 9, itemName: '透明の水筒', itemCategory: '生活用品', foundAt: '2026-06-12T13:00:00', building: 'その他', floor: 'その他', locationDetail: '体育館', storageDeadline: '2027-06-11T23:59:00', isRead: false, postImageUrls: [samplePhoto('1773319295520-29d8a856e6e1')] },
    { handoverId: 10, postId: 10, itemName: 'キーホルダーと鍵', itemCategory: '貴重品', foundAt: '2026-03-11T13:00:00', building: '1号館', floor: '1階', locationDetail: '', storageDeadline: '2027-03-10T23:59:00', isRead: true, postImageUrls: [samplePhoto('1643804926339-e94f0a655185')] },
  ],
}

// 仮の受け渡し記録。承認を取り消した申請は状態を保持した上で一覧の対象外にする。
const mockRecords = Object.entries(mockHandovers).flatMap(([status, items]) => items.map((item) => ({
  item,
  applicationStatus: 'APPROVED',
  handedOverAt: status === 'done' ? '2026-10-14T13:00:00+09:00' : null,
})))

function handoverStatus(record) {
  return record.handedOverAt ? 'done' : 'before'
}

// URL と返却データの形はバックエンドの実装に合わせて確認する。
export async function getHandovers(status) {
  if (USE_MOCK) {
    await wait(200)
    return mockRecords
      .filter((record) => record.applicationStatus === 'APPROVED' && handoverStatus(record) === status)
      .map(({ item }) => item)
  }
  return apiFetch('/api/admin/handovers', { query: { status } })
}

function findMockHandover(id) {
  return mockRecords.find(({ item, applicationStatus }) => String(item.handoverId) === id && applicationStatus === 'APPROVED')
}

// K-2（仮）。一覧と同じ仮データを使い、詳細表示用の項目を補う。
// 申請者（applicant）の項目: nickname・email ← users.nickname・email、lostDetail・itemFeatures ← applications.lost_detail・item_features
export async function getHandoverDetail(id) {
  if (!USE_MOCK) return apiFetch(`/api/admin/handovers/${encodeURIComponent(id)}`)

  await wait(200)
  const entry = findMockHandover(id)
  if (!entry) throw new Error('NOT_FOUND')

  const { item } = entry
  const status = handoverStatus(entry)
  const firstItem = item.handoverId === 1
  // 財布の切り抜きを変え、写真の切り替えを確認できるようにする。
  const photo = samplePhoto('1579014134953-1580d7f123f3', 640)
  const postImageUrls = firstItem ? [photo, `${photo}&h=640`, `${photo}&h=320`] : item.postImageUrls
  return {
    status,
    item: {
      ...item,
      postImageUrls,
      itemStatus: status === 'done' ? 'RETURNED' : 'ARRIVED',
    },
    applicant: {
      nickname: firstItem ? 'りんご' : `受け渡し対象者 ${item.handoverId}`,
      email: `applicant-${item.handoverId}@example.com`,
      lostDetail: `${formatFoundLocation(item)}に立ち寄ったあとで、${item.itemName}が見当たらないことに気付きました。\nその場所に置き忘れたと思います。`,
      itemFeatures: firstItem ? '黒い二つ折り財布で、角に少し擦れがあります。' : `持ち物は${item.itemName}です。`,
    },
  }
}

// G054 の表示後、モック内だけで G053 の既読状態を更新する。
export function markHandoverAsRead(id) {
  if (!USE_MOCK) return
  const entry = findMockHandover(id)
  if (entry) entry.item.isRead = true
}

// K-3 / K-4 / K-5。戻り値は、次に開く G053 のタブ（'before' か 'done'）。
// 本物（12/14 バックエンド作成）:
//   action = 'handover'（受け渡し完了） → POST /api/admin/handovers/{id}/complete
//   action = 'release'（受け渡しの解除）→ POST /api/admin/handovers/{id}/release
//   action = 'cancel'（承認の取消）    → POST /api/admin/applications/{applicationId}/cancel-approval { reason }
//     ※ 設計書の K-3 は「申請ID」で受けるので、先に K-2（受け渡しの詳細）で applicationId を調べる
//   エラーのコードはモックと同じ（INVALID_HANDOVER_STATE・CANCEL_REASON_REQUIRED・NOT_FOUND）
// モック: 受け渡しモック内でのみ更新し、G053・G054 に反映する。
export async function updateHandover(id, action, reason) {
  if (!USE_MOCK) {
    const path = `/api/admin/handovers/${encodeURIComponent(id)}`
    if (action === 'handover') return (await apiFetch(`${path}/complete`, { method: 'POST' })).status
    if (action === 'release') return (await apiFetch(`${path}/release`, { method: 'POST' })).status
    if (action === 'cancel') {
      const { applicationId } = await apiFetch(path)
      await apiFetch(`/api/admin/applications/${encodeURIComponent(applicationId)}/cancel-approval`, {
        method: 'POST',
        json: { reason },
      })
      return 'before'
    }
    throw new Error('INVALID_HANDOVER_STATE')
  }
  await wait(200)

  const record = findMockHandover(id)
  if (!record) throw new Error('NOT_FOUND')
  if (action === 'release' && record.handedOverAt) {
    record.handedOverAt = null
    return 'before'
  }
  if (action === 'handover' && !record.handedOverAt) {
    record.handedOverAt = new Date().toISOString()
    return 'done'
  }
  if (action === 'cancel' && !record.handedOverAt) {
    if (reason !== 'mistake' && reason !== 'identity') throw new Error('CANCEL_REASON_REQUIRED')
    record.applicationStatus = reason === 'mistake' ? 'PENDING' : 'REJECTED'
    return 'before'
  }
  throw new Error('INVALID_HANDOVER_STATE')
}
