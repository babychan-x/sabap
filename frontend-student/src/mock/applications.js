// 受け取り申請の仮データ（自分が行った申請。バックエンドが出来るまでの仮）。
// G033 受け取り申請一覧・G014 承認詳細・G034 受け渡し済み詳細が、api/applications.js を通して共通で使う。
// 申請した落とし物は、postId で mock/items.js からつなぐ。
//
// 項目名は、DB の列（database/schema.sql）が分かる名前にそろえた（11/27。名前は仮）:
//   applicationId      申請ID（G014・G034 の URL に使う）       ← applications.application_id
//   postId             申請した落とし物の投稿ID                  ← applications.post_id
//   applicationStatus  申請状況 PENDING（承認待ち）/ APPROVED（承認済み）/ REJECTED（却下済み）/ EXPIRED（期限切れ）
//                                                                ← applications.application_status
//                      ※ 第3.0版（要件定義書 第4.0版）で4種類。EXPIRED は値の名前が案（DB設計書にはまだ無い。要確認）
//                        12/02: 前の WITHDRAWN（取り下げ済み）は第3.0版で無くなったので、107 を EXPIRED にした
//   isHandedOver       受け渡し済みか                            ← handovers.handed_over_at に値があるか
//   isResultRead       結果を確認したか（false で、結果が出ている申請には NEW マーク） ← ※ DB に列が無い（要確認）
//   isMessageSent      感謝メッセージを送ったか                  ← messages に、この受け渡しの行があるか
//   appliedAt          申請日時                                  ← applications.created_at
//   lostDetail         落としたときの詳細（G018 の1つ目の欄。200字以下。G014・G019・G034 で表示する）
//   itemFeatures       落とし物の特徴（G018 の2つ目の欄。400字以下。G014・G019・G034 で表示する）
//                      ← DB は applications.reason の1列だけ（2つの列に分けるか、つなげて入れるかはバックエンドと相談。仮）
//                      12/02: 前の applicationReason（1つの申請理由）をやめて、G018 の2つの欄と同じ形にした。文章は仮のもの
//   pickupDeadline     受け取り期限（承認のとき。G014 で表示する） ← handovers.pickup_end_at（この列で合っているか要確認）
//   canReapply         もう一度申請できるか（G015。期限切れで、受け取り申請の禁止条件に当たらないときだけ true）
//                      ← ※ 【仮】列ではない。サーバーが計算して返す想定（モックでは api/applications.js の withPost で計算する。12/4）
//   pickupLocation     受け取り場所（承認のとき。G014 で表示する） ← ※ DB に列が無い（いつも「学生厚生」なら固定の文字でよい。要確認）
//
// ※ 101〜103 の受け取り期限・受け取り場所は、前の G014（承認詳細。他のメンバーの画面）の仮データの値を使った。
//   落とし物の中身は mock/items.js のものになる（前の G014 の仮データとは、名前などが少し違う）。
export const mockApplications = [
  { applicationId: 101, postId: 1, applicationStatus: 'APPROVED', isHandedOver: false, isResultRead: false, isMessageSent: false, appliedAt: '2026-10-13T16:00:00', lostDetail: '10月13日の15時半ごろ、1号館の演習室で講義を受けていました。休憩時間に財布を出し入れしたので、そのまま机に置き忘れたと思います。', itemFeatures: '黒い革の二つ折り財布です。中に学生証と、駅の名前が書いた定期券が入っています。角が少しすり切れています。', pickupDeadline: '2026-10-27T16:00:00', pickupLocation: '学生厚生' },
  { applicationId: 102, postId: 5, applicationStatus: 'REJECTED', isHandedOver: false, isResultRead: false, isMessageSent: false, appliedAt: '2026-10-13T15:00:00', lostDetail: '10月12日の3限のあと、2号館3階の教室で充電していて、そのまま置き忘れたかもしれません。', itemFeatures: '白いiPhoneで、透明のケースに入っています。ケースの裏に、星のシールが1枚貼ってあります。', pickupDeadline: null, pickupLocation: '' },
  { applicationId: 103, postId: 3, applicationStatus: 'APPROVED', isHandedOver: false, isResultRead: true, isMessageSent: false, appliedAt: '2026-10-12T13:00:00', lostDetail: '体育館で授業があった日の14時ごろ、更衣室の近くのベンチで財布を出しました。そのあと見当たらなくなりました。', itemFeatures: 'ピンクの長財布で、留め具はボタンです。中に学生証と、図書館の利用カードが入っています。', pickupDeadline: '2026-10-27T13:00:00', pickupLocation: '学生厚生' },
  { applicationId: 104, postId: 4, applicationStatus: 'APPROVED', isHandedOver: true, isResultRead: true, isMessageSent: false, appliedAt: '2026-10-10T13:00:00', lostDetail: '10月9日の13時ごろ、食堂で昼ごはんを食べたあと、席に財布を置いたまま講義に向かってしまいました。', itemFeatures: '茶色の革の財布です。中に白いレースのハンカチと目薬が入っています。', pickupDeadline: null, pickupLocation: '' },
  { applicationId: 105, postId: 6, applicationStatus: 'APPROVED', isHandedOver: true, isResultRead: true, isMessageSent: true, appliedAt: '2026-06-12T13:00:00', lostDetail: '6月11日の14時ごろ、体育館で部活の練習をしたあと、壁ぎわに置いたまま帰ってしまいました。', itemFeatures: '青いステンレスの水筒で、500mlくらいです。ふたに名前の頭文字「K」のシールが貼ってあります。', pickupDeadline: null, pickupLocation: '' },
  { applicationId: 106, postId: 2, applicationStatus: 'PENDING', isHandedOver: false, isResultRead: false, isMessageSent: false, appliedAt: '2026-10-14T10:00:00', lostDetail: '10月13日の15時ごろ、2号館の自習スペースで勉強していて、帰るときに財布が無いことに気づきました。', itemFeatures: 'こげ茶の二つ折り財布です。中にポイントカードが3枚と、千円札が2枚くらい入っています。', pickupDeadline: null, pickupLocation: '' },
  { applicationId: 107, postId: 13, applicationStatus: 'EXPIRED', isHandedOver: false, isResultRead: true, isMessageSent: false, appliedAt: '2026-11-27T18:00:00', lostDetail: '11月27日のお昼ごろ、2号館1階の教室で授業を受けたあと、机の上に置き忘れたと思います。', itemFeatures: '花柄の布のペンケースです。中に青いシャープペンと、名前を書いた消しゴムが入っています。', pickupDeadline: null, pickupLocation: '' },
  // 12/02 追加: 管理者に非表示にされた投稿（16）への申請。G033・G014 では、落とし物の代わりに「非表示にされている」と出る
  // 12/4 追加: 期限切れで、再申請できない申請（落とし物 7 が処分済み）。G015 で「再申請できない」案内が出ることの確認用（仮のデータ）
  { applicationId: 109, postId: 7, applicationStatus: 'EXPIRED', isHandedOver: false, isResultRead: true, isMessageSent: false, appliedAt: '2025-10-06T12:00:00', lostDetail: '10月5日の夕方、学生食堂でかばんから出したときに、いすの上に置き忘れたと思います。', itemFeatures: 'グレーのウールのマフラーで、端に白い線が2本入っています。', pickupDeadline: null, pickupLocation: '' },
  { applicationId: 108, postId: 16, applicationStatus: 'REJECTED', isHandedOver: false, isResultRead: true, isMessageSent: false, appliedAt: '2026-11-20T10:00:00', lostDetail: '11月19日の18時ごろ、屋外のベンチで休んでいたときに、脱いで横に置いたまま帰ってしまいました。', itemFeatures: '黒いナイロンのジャケットで、胸に白い小さなロゴがあります。ポケットに自転車の鍵が入っています。', pickupDeadline: null, pickupLocation: '' },
]
