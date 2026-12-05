import { apiFetch, USE_MOCK, wait } from './client'

// K-1 の表示確認用データ（仮）。写真は既存のモックで使っているサンプル。
const samplePhoto = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=240&q=80`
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

// URL と返却データの形はバックエンドの実装に合わせて確認する。
export async function getHandovers(status) {
  if (USE_MOCK) {
    await wait(200)
    return mockHandovers[status]
  }
  return apiFetch('/api/admin/handovers', { query: { status } })
}
