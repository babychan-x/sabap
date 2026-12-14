import { apiFetch, USE_MOCK, wait } from './client'

// G051 の表示確認用データ（仮）。既読状態と送信内容はいずれもサンプル。
// 12/13: 項目名を DB の列が分かる名前にそろえた（学生用 mock/messages.js と同じ名前。名前は仮。API の JSON はバックエンドと合わせる）:
//   messageId       メッセージID（G052 の URL /messages/:id に使う） ← messages.message_id（前は id）
//   senderNickname  送った学生のニックネーム ← users.nickname（messages → handovers → applications.user_id でたどる。前は nickname）
//   messageBody     本文（1〜140文字） ← messages.message（前は body）
//   sentAt          送信日時 ← messages.sent_at
//   isRead          管理者が詳細を見たか ← ※ messages.is_read が、学生（受け取った人）の既読か管理者の既読かは要確認
const mockMessages = [
  { messageId: 4, senderNickname: 'レモンティー', messageBody: 'うっかり落として本当に焦っていたので、投稿していただけて助かりました。ありがとうございます。', sentAt: '2026-09-12T13:00:00+09:00', isRead: true },
  { messageId: 1, senderNickname: 'こなん', messageBody: '大事な眼鏡が無事に戻ってきました！見通しの悪い場所で見つけて届けてくださって、ありがとうございました。', sentAt: '2026-10-13T13:00:00+09:00', isRead: false },
  { messageId: 2, senderNickname: 'ゆうP', messageBody: '手元に届きました。親切に投稿していただき、ありがとうございます。これからはなくさないように気を付けます。', sentAt: '2026-10-12T13:00:00+09:00', isRead: false },
  { messageId: 3, senderNickname: 'Yuki', messageBody: 'ひろって届けてくださり、本当に助かりました。ご対応いただき、ありがとうございます。', sentAt: '2026-09-13T13:00:00+09:00', isRead: false },
  { messageId: 5, senderNickname: 'うたろう', messageBody: 'お気に入りのめじるしだったので見つかって良かったです。ありがとうございました。', sentAt: '2026-06-11T13:00:00+09:00', isRead: true },
  { messageId: 6, senderNickname: 'yui', messageBody: '高価なものなので諦めかけていました。本当にありがとうございます。', sentAt: '2026-06-10T13:00:00+09:00', isRead: true },
  { messageId: 7, senderNickname: 'オムレツカレー', messageBody: '買ったばかりのマウスだったので、投稿を見て安心しました。届けてくださって感謝しています。', sentAt: '2026-06-09T13:00:00+09:00', isRead: true },
  { messageId: 8, senderNickname: 'ねこ', messageBody: '定期がないと本当に困るので、すぐに投稿してもらえて助かりました。ありがとうございました。', sentAt: '2026-06-08T13:00:00+09:00', isRead: true },
  { messageId: 9, senderNickname: 'みかん', messageBody: '鍵が見つかりました。届けてくださってありがとうございます。', sentAt: '2026-06-07T13:00:00+09:00', isRead: true },
  { messageId: 10, senderNickname: 'なつ', messageBody: 'ノートを受け取れました。大切に使います。ありがとうございました。', sentAt: '2026-06-06T13:00:00+09:00', isRead: true },
]

// G052 の落とし物と送信者情報（仮）。写真は学生側の既存モックと同じサンプル。
// 落とし物の項目名は api/posts.js と同じ（itemName・itemCategory・postImageUrls など）
const samplePhoto = (id, width = 640) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`
const umbrellaPhoto = '1514882651048-f09572b0233e'
const mockItems = {
  1: { itemName: '眼鏡', itemCategory: '生活用品', postImageUrls: [samplePhoto('1648364210384-1d843fe77c29')] },
  2: { itemName: '財布', itemCategory: '貴重品', postImageUrls: [samplePhoto('1579014134953-1580d7f123f3')] },
  // 同じサンプル写真の切り抜きで、複数枚の切り替えを確認できるようにする。
  3: { itemName: '傘', itemCategory: '傘', postImageUrls: [samplePhoto(umbrellaPhoto), `${samplePhoto(umbrellaPhoto)}&h=640`, `${samplePhoto(umbrellaPhoto)}&h=320`] },
  4: { itemName: '水筒', itemCategory: '生活用品' },
  5: { itemName: 'キーホルダー', itemCategory: 'その他' },
  6: { itemName: 'イヤホン', itemCategory: '電子機器' },
  7: { itemName: 'マウス', itemCategory: '電子機器' },
  8: { itemName: '定期券', itemCategory: '貴重品' },
  9: { itemName: '鍵', itemCategory: '貴重品', postImageUrls: [samplePhoto('1643804926339-e94f0a655185')] },
  10: { itemName: 'ノート', itemCategory: 'その他' },
}

function findMockMessage(id) {
  return mockMessages.find((message) => String(message.messageId) === id)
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
// senderEmail（送った学生のメールアドレス） ← users.email（前は email）
export async function getMessageDetail(id) {
  if (!USE_MOCK) return apiFetch(`/api/admin/messages/${encodeURIComponent(id)}`)

  await wait(200)
  const message = findMockMessage(id)
  if (!message) throw new Error('NOT_FOUND')

  return {
    ...message,
    senderEmail: `sender-${message.messageId}@example.com`,
    item: {
      foundAt: '2026-06-01T18:00:00',
      building: '1号館',
      floor: '1階',
      locationDetail: '',
      itemStatus: 'RETURNED',
      postImageUrls: [],
      ...mockItems[message.messageId],
    },
  }
}

// 詳細表示後にモック内だけで既読を保持し、G051 の取得結果に反映する。
export function markMessageAsRead(id) {
  if (!USE_MOCK) return
  const message = findMockMessage(id)
  if (message) message.isRead = true
}

// J-3（D007）感謝メッセージの削除。
// 本物: DELETE /api/admin/messages/{id}（12/14 バックエンド作成。成功は 204、無ければ NOT_FOUND）
// モック: モックの一覧だけを更新する。
export async function deleteMessage(id) {
  if (!USE_MOCK) {
    await apiFetch(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' })
    return
  }

  await wait(200)
  const index = mockMessages.findIndex((message) => String(message.messageId) === id)
  if (index === -1) throw new Error('NOT_FOUND')
  mockMessages.splice(index, 1)
}
