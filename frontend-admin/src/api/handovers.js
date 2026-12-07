import { apiFetch, USE_MOCK, wait } from './client'

// K-1 の表示確認用データ（仮）。写真は既存のモックで使っているサンプル。
const samplePhoto = (id, width = 240) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`
const mockHandovers = {
  before: [
    { id: 1, name: '黒い折り畳み財布', category: '財布', foundDateTime: '2026/10/13 16:00', foundPlace: '1号館', storageDeadline: '2027/10/12 23:59', isRead: false, imageUrl: samplePhoto('1579014134953-1580d7f123f3') },
    { id: 2, name: '眼鏡', category: '生活用品', foundDateTime: '2026/10/12 18:00', foundPlace: '4号館', storageDeadline: '2027/10/11 23:59', isRead: false, imageUrl: samplePhoto('1648364210384-1d843fe77c29') },
    { id: 3, name: 'ピンクポーチ', category: '収納', foundDateTime: '2026/10/13 13:00', foundPlace: '食堂', storageDeadline: '2027/10/12 23:59', isRead: false },
    { id: 4, name: '黒い布マスク', category: 'マスク', foundDateTime: '2026/09/12 14:00', foundPlace: '4号館', storageDeadline: '2027/09/11 23:59', isRead: true },
    { id: 5, name: 'ボールペン三本', category: '筆記具', foundDateTime: '2026/09/04 16:00', foundPlace: '1号館', storageDeadline: '2027/09/03 23:59', isRead: true, imageUrl: samplePhoto('1601311911926-dbdae16e54c9') },
    { id: 6, name: '折りたたみ傘（黒）', category: '傘', foundDateTime: '2026/08/11 19:00', foundPlace: '5号館', storageDeadline: '2027/08/10 23:59', isRead: true, imageUrl: samplePhoto('1514882651048-f09572b0233e') },
    { id: 7, name: 'シュシュ二個', category: '雑貨', foundDateTime: '2026/08/10 18:00', foundPlace: '3号館', storageDeadline: '2027/08/09 23:59', isRead: true },
    { id: 8, name: 'ベージュの小銭入れ', category: '財布', foundDateTime: '2026/07/27 13:00', foundPlace: '食堂', storageDeadline: '2027/07/26 23:59', isRead: true },
  ],
  done: [
    { id: 9, name: '透明の水筒', category: '生活用品', foundDateTime: '2026/06/12 13:00', foundPlace: '体育館', storageDeadline: '2027/06/11 23:59', isRead: false, imageUrl: samplePhoto('1773319295520-29d8a856e6e1') },
    { id: 10, name: 'キーホルダーと鍵', category: '貴重品', foundDateTime: '2026/03/11 13:00', foundPlace: '1号館', storageDeadline: '2027/03/10 23:59', isRead: true, imageUrl: samplePhoto('1643804926339-e94f0a655185') },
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
  return mockRecords.find(({ item, applicationStatus }) => String(item.id) === id && applicationStatus === 'APPROVED')
}

// K-2（仮）。一覧と同じ仮データを使い、詳細表示用の項目を補う。
export async function getHandoverDetail(id) {
  if (!USE_MOCK) return apiFetch(`/api/admin/handovers/${encodeURIComponent(id)}`)

  await wait(200)
  const entry = findMockHandover(id)
  if (!entry) throw new Error('NOT_FOUND')

  const { item } = entry
  const status = handoverStatus(entry)
  const firstItem = item.id === 1
  // 財布の切り抜きを変え、写真の切り替えを確認できるようにする。
  const photo = samplePhoto('1579014134953-1580d7f123f3', 640)
  const photos = firstItem ? [photo, `${photo}&h=640`, `${photo}&h=320`] : [item.imageUrl].filter(Boolean)
  return {
    status,
    item: {
      ...item,
      photos,
      storageStatus: status === 'done' ? '受け渡し済み' : '学生厚生到着済み',
      storageNote: firstItem ? '学生厚生課の窓口で保管中' : '',
    },
    applicant: {
      nickname: firstItem ? 'りんご' : `受け渡し対象者 ${item.id}`,
      email: `applicant-${item.id}@example.com`,
      detail: `${item.foundPlace}に立ち寄ったあとで、${item.name}が見当たらないことに気付きました。\nその場所に置き忘れたと思います。`,
      feature: firstItem ? '黒い二つ折り財布で、角に少し擦れがあります。' : `持ち物は${item.name}です。`,
    },
  }
}

// G054 の表示後、モック内だけで G053 の既読状態を更新する。
export function markHandoverAsRead(id) {
  if (!USE_MOCK) return
  const entry = findMockHandover(id)
  if (entry) entry.item.isRead = true
}

// K-3 / K-4 / K-5（仮）。受け渡しモック内でのみ更新し、G053・G054 に反映する。
export async function updateHandover(id, action, reason) {
  if (!USE_MOCK) throw new Error('HANDOVER_UNAVAILABLE')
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
