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
