import { apiFetch, USE_MOCK, wait } from './client'

// G051 の表示確認用データ（仮）。既読状態と送信内容はいずれもサンプル。
const mockMessages = [
  { id: 4, nickname: 'レモンティー', body: 'うっかり落として本当に焦っていたので、投稿していただけて助かりました。ありがとうございます。', sentAt: '2026-09-12T13:00:00+09:00', isRead: true },
  { id: 1, nickname: 'こなん', body: '大事な眼鏡が無事に戻ってきました！見通しの悪い場所で見つけて届けてくださって、ありがとうございました。', sentAt: '2026-10-13T13:00:00+09:00', isRead: false },
  { id: 2, nickname: 'ゆうP', body: '手元に届きました。親切に投稿していただき、ありがとうございます。これからはなくさないように気を付けます。', sentAt: '2026-10-12T13:00:00+09:00', isRead: false },
  { id: 3, nickname: 'Yuki', body: 'ひろって届けてくださり、本当に助かりました。ご対応いただき、ありがとうございます。', sentAt: '2026-09-13T13:00:00+09:00', isRead: false },
  { id: 5, nickname: 'うたろう', body: 'お気に入りのめじるしだったので見つかって良かったです。ありがとうございました。', sentAt: '2026-06-11T13:00:00+09:00', isRead: true },
  { id: 6, nickname: 'yui', body: '高価なものなので諦めかけていました。本当にありがとうございます。', sentAt: '2026-06-10T13:00:00+09:00', isRead: true },
  { id: 7, nickname: 'オムレツカレー', body: '買ったばかりのマウスだったので、投稿を見て安心しました。届けてくださって感謝しています。', sentAt: '2026-06-09T13:00:00+09:00', isRead: true },
  { id: 8, nickname: 'ねこ', body: '定期がないと本当に困るので、すぐに投稿してもらえて助かりました。ありがとうございました。', sentAt: '2026-06-08T13:00:00+09:00', isRead: true },
  { id: 9, nickname: 'みかん', body: '鍵が見つかりました。届けてくださってありがとうございます。', sentAt: '2026-06-07T13:00:00+09:00', isRead: true },
  { id: 10, nickname: 'なつ', body: 'ノートを受け取れました。大切に使います。ありがとうございました。', sentAt: '2026-06-06T13:00:00+09:00', isRead: true },
]

// G052 の落とし物と送信者情報（仮）。写真は学生側の既存モックと同じサンプル。
const samplePhoto = (id, width = 640) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`
const umbrellaPhoto = '1514882651048-f09572b0233e'
const mockItems = {
  1: { name: '眼鏡', category: '生活用品', photos: [samplePhoto('1648364210384-1d843fe77c29')] },
  2: { name: '財布', category: '貴重品', photos: [samplePhoto('1579014134953-1580d7f123f3')] },
  // 同じサンプル写真の切り抜きで、複数枚の切り替えを確認できるようにする。
  3: { name: '傘', category: '傘', photos: [samplePhoto(umbrellaPhoto), `${samplePhoto(umbrellaPhoto)}&h=640`, `${samplePhoto(umbrellaPhoto)}&h=320`] },
  4: { name: '水筒', category: '生活用品' },
  5: { name: 'キーホルダー', category: 'その他' },
  6: { name: 'イヤホン', category: '電子機器' },
  7: { name: 'マウス', category: '電子機器' },
  8: { name: '定期券', category: '貴重品' },
  9: { name: '鍵', category: '貴重品', photos: [samplePhoto('1643804926339-e94f0a655185')] },
  10: { name: 'ノート', category: 'その他' },
}

// J-1（仮）。URL と返却データの形はバックエンドの実装に合わせて確認する。
export async function getMessages() {
  let messages
  if (USE_MOCK) {
    await wait(200)
    messages = mockMessages
  } else {
    messages = await apiFetch('/api/admin/messages')
  }
  return messages.toSorted((first, second) => Date.parse(second.sentAt) - Date.parse(first.sentAt))
}

// J-2（仮）。本番の既読保存方法と返却データの形は未確認。
export async function getMessageDetail(id) {
  if (!USE_MOCK) return apiFetch(`/api/admin/messages/${encodeURIComponent(id)}`)

  await wait(200)
  const message = mockMessages.find(({ id: messageId }) => String(messageId) === id)
  if (!message) throw new Error('NOT_FOUND')

  return {
    ...message,
    email: `sender-${message.id}@example.com`,
    item: {
      foundDateTime: '2026/06/01 18:00',
      foundPlace: '1号館',
      storageStatus: '受け渡し済み',
      storageNote: message.id === 3 ? '学生厚生課の窓口で受け渡し' : '',
      ...mockItems[message.id],
    },
  }
}

// 詳細表示後にモック内だけで既読を保持し、G051 の取得結果に反映する。
export function markMessageAsRead(id) {
  if (!USE_MOCK) return
  const message = mockMessages.find(({ id: messageId }) => String(messageId) === id)
  if (message) message.isRead = true
}

// D007 の確認用。正式な削除 API が未確認のため、モックの一覧だけを更新する。
export async function deleteMessage(id) {
  if (!USE_MOCK) throw new Error('DELETE_UNAVAILABLE')

  await wait(200)
  const index = mockMessages.findIndex(({ id: messageId }) => String(messageId) === id)
  if (index === -1) throw new Error('NOT_FOUND')
  mockMessages.splice(index, 1)
}
