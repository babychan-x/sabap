// 通知の仮データ（バックエンドが出来るまでの仮）。
// G012 通知画面が、api/notifications.js を通して使う。
//
// 項目名は、DB の列（database/schema.sql）が分かる名前にそろえた（11/28。名前は仮）:
//   notificationId    通知ID                                   ← notifications.notification_id
//   notificationType  通知の種類（APPLICATION_RESULT など。一覧は G012 の NOTIFICATION_TYPES。12/17 VPS の DB のお試しデータに合わせた）← notifications.notification_type
//                     ※ 種類の値は DB 設計書で決まっていない（仮）
//   isRead            既読か（false の通知に NEW マーク）       ← notifications.is_read
//   createdAt         通知日時                                 ← notifications.created_at
//   postId            対象の落とし物の投稿ID                     ← ※ notifications に列が無い（要確認）
//                     感謝メッセージの通知（MESSAGE_RECEIVED）は、自分の投稿なので mock/myPosts.js からつなぐ
//                     それ以外は、自分が申請した・見ている落とし物なので mock/items.js からつなぐ
//   applicationId     押したときに開く申請の ID（G014・G034）    ← ※ notifications に列が無い（要確認）
//   messageId         押したときに開くメッセージの ID（G013）    ← ※ notifications に列が無い（要確認）
//
//   title             通知の題名（承認・却下の見分けに使う）     ← notifications.title
// ※ 本物のサーバーは notifications.message（通知の本文）も返し、画面はそれをそのまま出す（12/17）。
//   仮データには message が無いので、画面が種類ごとに「『落とし物名』の受け取り申請が承認されました。」のように作る。
// ※ 申請（101〜104）は mock/applications.js、メッセージ（201・202）は mock/messages.js と同じ内容にそろえた。
//   前の G012（他のメンバーの画面）の仮データ6件を、もとにしている。
export const mockNotifications = [
  {
    notificationId: 1,
    notificationType: 'APPLICATION_RESULT',
    title: '申請が承認されました',
    isRead: false,
    createdAt: '2026-10-13T16:00:00',
    postId: 1, // 黒い折り畳み財布
    applicationId: 101,
    messageId: null,
  },
  {
    notificationId: 2,
    notificationType: 'APPLICATION_RESULT',
    title: '申請が却下されました',
    isRead: false,
    createdAt: '2026-10-13T15:00:00',
    postId: 5, // iPhone（白）
    applicationId: 102,
    messageId: null,
  },
  {
    notificationId: 3,
    notificationType: 'HANDOVER_COMPLETED',
    isRead: false,
    createdAt: '2026-10-13T14:00:00',
    postId: 4, // 茶色の財布（受け渡し済み・メッセージ未送信）
    applicationId: 104,
    messageId: null,
  },
  {
    notificationId: 4,
    notificationType: 'MESSAGE_RECEIVED',
    isRead: true,
    createdAt: '2026-10-13T13:00:00',
    postId: 1, // 自分の投稿の「眼鏡」（mock/myPosts.js）
    applicationId: null,
    messageId: 201,
  },
  {
    notificationId: 5,
    notificationType: 'APPLICATION_RESULT',
    title: '申請が承認されました',
    isRead: true,
    createdAt: '2026-10-12T18:00:00',
    postId: 3, // ピンクの財布
    applicationId: 103,
    messageId: null,
  },
  {
    notificationId: 6,
    notificationType: 'MESSAGE_RECEIVED',
    isRead: true,
    createdAt: '2026-10-11T13:00:00',
    postId: 7, // 自分の投稿の「英単語ターゲット1900」（mock/myPosts.js）
    applicationId: null,
    messageId: 202,
  },
  {
    // 12/4 追加: 申請 107（ペンケース）の承認が、期限切れで取り消された通知。押すと G015 申請結果詳細へ（仮のデータ）
    notificationId: 8,
    notificationType: 'APPLICATION_EXPIRED',
    isRead: false,
    createdAt: '2026-11-30T00:00:00',
    postId: 13, // ペンケース（花柄）
    applicationId: 107,
    messageId: null,
  },
  {
    // 12/02 追加: 管理者に非表示にされた投稿（16）への申請 108 の却下。G012 では、落とし物名の代わりに非表示の旨を出す
    notificationId: 7,
    notificationType: 'APPLICATION_RESULT',
    title: '申請が却下されました',
    isRead: true,
    createdAt: '2026-11-21T10:00:00',
    postId: 16, // 黒いジャケット（mock/items.js。isHidden: true）
    applicationId: 108,
    messageId: null,
  },
]
