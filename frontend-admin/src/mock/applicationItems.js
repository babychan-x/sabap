// 受け取り申請のある落とし物の一覧の仮データ（G049。バックエンドが出来るまでの仮。12/05 作成）。
// api/applications.js の getApplicationItems が、USE_MOCK = true の間だけ使う。
// 落とし物の名前・カテゴリー・拾得日時・拾得場所・保管期限・写真は、学生用の仮データ（frontend-student/src/mock/items.js）と同じものにした。
//
// 項目名は、DB の列が分かる名前（学生用と同じ。名前は仮）:
//   postId            投稿ID（G050 の URL /applications/:itemId に使う） ← lost_item_posts.post_id
//   itemName          落とし物名                     ← lost_item_posts.item_name
//   itemCategory      カテゴリー                     ← lost_item_posts.category
//   foundAt           拾得日時（ISO形式の文字列）    ← lost_item_posts.found_at
//   building          発見場所の号館（必須）         ← lost_item_posts.building
//   floor             発見場所の階数（必須）         ← lost_item_posts.floor
//   locationDetail    発見場所の詳細（任意。未入力は空文字） ← lost_item_posts.location_detail
//                     ※ 12/13: DB の変更（12/07）に合わせて、前の foundLocation（1つの文字）を3つに分けた（学生用と同じ）。
//                       画面に出すときは utils/location.js の formatFoundLocation でつなげる
//   storageDeadline   保管期限（ISO形式の文字列）    ← ※ DB に列が無い（要確認。学生用と同じ）
//   postImageUrls     写真のURLの配列（0〜4枚）      ← post_images.image_path
//   applicationCount  この落とし物への受け取り申請の件数 ← applications の行数（数え方・どの状況の申請を数えるかは未確認。仮）
//
// ※ G050（申請詳細。メンバーが作成）の仮データは、いまは落とし物 1（黒い折り畳み財布・申請2件）だけ。
//   ほかのカードを押すと、G050 は「見つからない」になる（G050 の仮データを増やすかは、作った人と相談）。
const unsplash = (photoId) => `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=800&q=80`

export const mockApplicationItems = [
  {
    postId: 1,
    itemName: '黒い折り畳み財布',
    itemCategory: '貴重品',
    foundAt: '2026-10-13T16:00:00',
    building: '1号館',
    floor: '1階',
    locationDetail: '',
    storageDeadline: '2027-10-12T23:59:00',
    postImageUrls: [unsplash('1579014134953-1580d7f123f3')],
    applicationCount: 2, // G050 の仮データ（りんご・うたろう）と同じ件数
  },
  {
    postId: 5,
    itemName: 'iPhone（白）',
    itemCategory: '電子機器',
    foundAt: '2026-10-12T15:00:00',
    building: '2号館',
    floor: '3階',
    locationDetail: '',
    storageDeadline: '2027-10-11T23:59:00',
    postImageUrls: [unsplash('1736173155811-e8142fd553ee')],
    applicationCount: 2,
  },
  {
    postId: 2,
    itemName: '二つ折り財布（こげ茶）',
    itemCategory: '貴重品',
    foundAt: '2026-10-13T15:00:00',
    building: '2号館',
    floor: '1階',
    locationDetail: '',
    storageDeadline: '2027-10-12T23:59:00',
    postImageUrls: [unsplash('1531190260877-c8d11eb5afaf')],
    applicationCount: 1,
  },
  {
    postId: 3,
    itemName: 'ピンクの財布',
    itemCategory: '貴重品',
    foundAt: '2025-12-11T14:00:00',
    building: 'その他',
    floor: 'その他',
    locationDetail: '体育館',
    storageDeadline: '2026-12-10T23:59:00', // 保管期限が近い（30日以内）ものの確認用
    postImageUrls: [unsplash('1634474588488-9107cd14e9f5')],
    applicationCount: 1,
  },
  {
    postId: 13,
    itemName: 'ペンケース（花柄）',
    itemCategory: '文具・書籍',
    foundAt: '2026-11-27T12:10:00',
    building: '2号館',
    floor: '1階',
    locationDetail: '',
    storageDeadline: '2027-11-26T23:59:00',
    postImageUrls: [unsplash('1606417465691-cd430ee3f624')],
    applicationCount: 1,
  },
  {
    postId: 12,
    itemName: 'USBメモリ（青）',
    itemCategory: '電子機器',
    foundAt: '2026-11-29T17:40:00',
    building: '5号館',
    floor: '2階',
    locationDetail: '',
    storageDeadline: '2027-11-28T23:59:00',
    postImageUrls: [], // 写真がないカードの確認用
    applicationCount: 3,
  },
]
