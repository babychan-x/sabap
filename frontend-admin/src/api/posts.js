import { apiFetch, USE_MOCK, wait } from './client'

const samplePhoto = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=240&q=80`

// G060 の表示確認用データ（仮）。既読状態と公開状態は別々に持つ。
const mockPosts = [
  { id: 1, name: '黒い折り畳み財布', category: '財布', foundDateTime: '2026/10/13 16:00', foundPlace: '1号館', storageDeadline: '2027/10/12 23:59', imageUrl: samplePhoto('1579014134953-1580d7f123f3'), isRead: false, isHidden: false },
  { id: 2, name: '眼鏡', category: '生活用品', foundDateTime: '2026/10/12 18:00', foundPlace: '4号館', storageDeadline: '2027/10/11 23:59', imageUrl: samplePhoto('1648364210384-1d843fe77c29'), isRead: false, isHidden: false },
  { id: 3, name: 'iPhone（白）', category: '電子機器', foundDateTime: '2026/10/12 14:00', foundPlace: '2号館', storageDeadline: '2027/10/11 23:59', imageUrl: samplePhoto('1736173155811-e8142fd553ee'), isRead: false, isHidden: false },
  { id: 4, name: 'ピンクポーチ', category: '収納', foundDateTime: '2026/10/13 13:00', foundPlace: '食堂', storageDeadline: '2027/10/12 23:59', isRead: false, isHidden: false },
  { id: 5, name: 'グレーのマフラー', category: '衣類', foundDateTime: '2026/08/11 19:00', foundPlace: '5号館', storageDeadline: '2027/08/10 23:59', imageUrl: samplePhoto('1706960784129-82c983b6d8e5'), isRead: false, isHidden: false },
  { id: 6, name: '青の水筒', category: '生活用品', foundDateTime: '2026/09/04 16:00', foundPlace: '体育館', storageDeadline: '2027/09/03 23:59', imageUrl: samplePhoto('1568395216634-ab1b1e848751'), isRead: true, isHidden: false },
  { id: 7, name: '青色のハンカチ', category: '雑貨', foundDateTime: '2026/08/10 18:00', foundPlace: '3号館', storageDeadline: '2027/08/09 23:59', isRead: true, isHidden: false },
  { id: 8, name: '水筒（ピンク）', category: '生活用品', foundDateTime: '2026/07/27 13:00', foundPlace: '食堂', storageDeadline: '2027/07/26 23:59', isRead: true, isHidden: false },
  { id: 9, name: '腕時計（シルバー）', category: '装飾品', foundDateTime: '2026/11/30 10:20', foundPlace: '4号館', storageDeadline: '2027/11/29 23:59', imageUrl: samplePhoto('1761078523947-29a103884945'), isRead: false, isHidden: true },
  { id: 10, name: '折りたたみ傘（黒）', category: '傘', foundDateTime: '2026/09/12 13:00', foundPlace: '体育館', storageDeadline: '2027/09/11 23:59', imageUrl: samplePhoto('1514882651048-f09572b0233e'), isRead: true, isHidden: true },
]

// M-1（仮）。URL と返却データの形はバックエンド実装時に確認する。
export async function getPosts(hidden) {
  if (USE_MOCK) {
    await wait(200)
    return mockPosts.filter((post) => post.isHidden === hidden)
  }
  return apiFetch('/api/admin/items', { query: { hidden } })
}
