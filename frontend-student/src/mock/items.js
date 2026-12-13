// 落とし物の仮データ（みんなが見られる、公開中の投稿。動作確認用。設計書の値ではない）。
// api/items.js の USE_MOCK = true の間だけ使う。G011・G016・G017・G018・G019 と、申請（G033・G034・G014）、
// 送ったメッセージ（G032・G013）が、このデータを共通で使う。
//
// 項目名は、DB の列（database/schema.sql）が分かる名前にそろえた（11/27。mock/myPosts.js と同じ名前。名前は仮）:
//   postId           投稿ID                        ← lost_item_posts.post_id
//   itemName         落とし物名                    ← lost_item_posts.item_name
//   itemCategory     落とし物のカテゴリー          ← lost_item_posts.category（選択肢は設計書で未定義。内部設計書 第12章）
//   foundAt          拾得日時（ISO形式の文字列）   ← lost_item_posts.found_at
//   building         発見場所の号館（必須）        ← lost_item_posts.building
//   floor            発見場所の階数（必須）        ← lost_item_posts.floor
//   locationDetail   発見場所の詳細（任意。未入力は空文字） ← lost_item_posts.location_detail
//                    ※ 12/13: DB の変更（12/07）に合わせて、前の foundLocation（1つの文字）を3つに分けた。
//                      画面に出すときは utils/postOptions.js の formatFoundLocation でつなげる。
//                      号館・階数の選択肢に無い場所（体育館・食堂など）は、号館・階数を「その他」にして、詳細に場所の名前を入れた（仮）。
//                      前の値が号館だけだったもの（「1号館」など）は、階数を仮に「1階」にした（DB では階数も必須のため）
//   itemStatus       保管場所ステータス            ← lost_item_posts.item_status（NOT_ARRIVED / ARRIVED / RETURNED / DISPOSED）
//                    ※ 前の storageLocation（保管場所の補足欄）は、DB の列が削除されたので、12/13 にやめた
//   isHidden         管理者に非表示にされた投稿か（true なら一覧 G011・G016 に出さず、G017 の申請ボタンも出さない。第3.0版）
//                    ← lost_item_posts.is_public の逆（isHidden = !is_public）
//   ※ 12/02: 前の hasMyApplication（申請したか）はやめた。第3.0版では「自分の申請の状況」でボタンを決めるので、
//     api/items.js の getItem が、mock/applications.js から自分の申請の状況（myApplicationStatus）を求めて付ける
//   itemDescription  特徴（未入力は空文字）        ← lost_item_posts.description
//   storageDeadline  保管期限（ISO形式の文字列）   ← ※ DB に列が無い（要確認）
//   postImageUrls    写真のURLの配列（0〜3枚）。写真がないときは空の配列 ← post_images.image_path
// 写真は、名前・特徴に合う写真を Unsplash（無料で使ってよい写真サービス。Unsplash ライセンス）から選んだもの（12/1）。
// 商品写真のようなものではなく、机・床・ベンチなどに置いてある物をそのまま撮ったような写真を選んだ。
// ほかの物（パソコン・時計・花など）が一緒に写っていない、その落とし物だけの写真にした。
// 本物の落とし物の写真ではない。表示にはインターネットへの接続が必要。
const unsplash = (photoId) => `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=800&q=80`

export const mockItems = [
  {
    postId: 1,
    itemName: '黒い折り畳み財布',
    itemCategory: '貴重品',
    foundAt: '2026-10-13T16:00:00',
    building: '1号館',
    floor: '1階',
    locationDetail: '',
    itemStatus: 'NOT_ARRIVED',
    isHidden: false,
    itemDescription: '',
    storageDeadline: '2027-10-12T23:59:00',
    postImageUrls: [unsplash('1579014134953-1580d7f123f3')],
  },
  {
    postId: 2,
    itemName: '二つ折り財布（こげ茶）', // 12/1: 写真に合わせて「長財布（水色）」から変えた
    itemCategory: '貴重品',
    foundAt: '2026-10-13T15:00:00',
    building: '2号館',
    floor: '1階',
    locationDetail: '',
    itemStatus: 'ARRIVED',
    isHidden: false,
    itemDescription: 'カードが数枚入っている',
    storageDeadline: '2027-10-12T23:59:00',
    postImageUrls: [unsplash('1531190260877-c8d11eb5afaf')],
  },
  {
    postId: 3,
    itemName: 'ピンクの財布',
    itemCategory: '貴重品',
    foundAt: '2025-12-11T14:00:00', // 12/1: 保管期限（1年後）が近いことに合わせて、約1年前の拾得にした
    building: 'その他',
    floor: 'その他',
    locationDetail: '体育館',
    itemStatus: 'ARRIVED',
    isHidden: false,
    itemDescription: '小さいキーホルダー付き',
    storageDeadline: '2026-12-10T23:59:00', // 期限まで30日以内（強調表示の確認用）
    postImageUrls: [unsplash('1634474588488-9107cd14e9f5')],
  },
  {
    postId: 4,
    itemName: '茶色の財布', // 12/1: 写真に合わせて「白財布」から変えた
    itemCategory: '貴重品',
    foundAt: '2026-10-09T13:00:00', // 12/1: 申請日（10/10）より前にした
    building: 'その他',
    floor: 'その他',
    locationDetail: '食堂',
    itemStatus: 'RETURNED',
    isHidden: false,
    itemDescription: '',
    storageDeadline: '2027-10-08T23:59:00',
    postImageUrls: [unsplash('1624538000860-24716b9050f2')],
  },
  {
    postId: 5,
    itemName: 'iPhone（白）',
    itemCategory: '電子機器',
    foundAt: '2026-10-12T15:00:00',
    building: '2号館',
    floor: '3階',
    locationDetail: '',
    itemStatus: 'ARRIVED',
    isHidden: false,
    itemDescription: '透明のケース',
    storageDeadline: '2027-10-11T23:59:00',
    postImageUrls: [unsplash('1736173155811-e8142fd553ee')],
  },
  {
    postId: 6,
    itemName: '青の水筒',
    itemCategory: '生活用品',
    foundAt: '2026-06-11T14:00:00', // 12/1: 申請日（6/12）より前にした
    building: 'その他',
    floor: 'その他',
    locationDetail: '体育館',
    itemStatus: 'RETURNED', // 12/1: 受け渡し済みの申請（105）があるので、到着済み → 受け渡し済み
    isHidden: false,
    itemDescription: '',
    storageDeadline: '2027-06-10T23:59:00',
    postImageUrls: [unsplash('1568395216634-ab1b1e848751')],
  },
  {
    postId: 7,
    itemName: 'グレーのマフラー',
    itemCategory: '衣類',
    foundAt: '2025-10-05T18:00:00', // 12/1: 処分済み（保管期限切れ）に合うように、1年以上前の拾得にした
    building: 'その他',
    floor: 'その他',
    locationDetail: '学生食堂',
    itemStatus: 'DISPOSED',
    isHidden: false,
    itemDescription: '',
    storageDeadline: '2026-10-04T23:59:00',
    postImageUrls: [unsplash('1706960784129-82c983b6d8e5')],
  },
  // ---------- 12/1 に足した、最近（11月下旬）の投稿 ----------
  {
    postId: 11,
    itemName: '腕時計（シルバー）',
    itemCategory: '装飾品',
    foundAt: '2026-11-30T10:20:00',
    building: '4号館',
    floor: '3階',
    locationDetail: '',
    itemStatus: 'NOT_ARRIVED',
    isHidden: false,
    itemDescription: '文字盤が白い、金属ベルトの腕時計',
    storageDeadline: '2027-11-29T23:59:00',
    postImageUrls: [unsplash('1761078523947-29a103884945')],
  },
  {
    postId: 12,
    itemName: 'USBメモリ（青）',
    itemCategory: '電子機器',
    foundAt: '2026-11-29T17:40:00',
    building: '5号館',
    floor: '2階',
    locationDetail: '',
    itemStatus: 'NOT_ARRIVED',
    isHidden: false,
    itemDescription: '',
    storageDeadline: '2027-11-28T23:59:00',
    postImageUrls: [unsplash('1691318531721-5603e3c3a8a9')],
  },
  {
    postId: 13,
    itemName: 'ペンケース（花柄）',
    itemCategory: '文具・書籍',
    foundAt: '2026-11-27T12:10:00',
    building: '2号館',
    floor: '1階',
    locationDetail: '',
    itemStatus: 'ARRIVED',
    isHidden: false,
    itemDescription: '中にペンとはさみが入っている',
    storageDeadline: '2027-11-26T23:59:00',
    postImageUrls: [unsplash('1606417465691-cd430ee3f624')],
  },
  {
    postId: 14,
    itemName: 'ニット帽（からし色）',
    itemCategory: '衣類',
    foundAt: '2026-11-25T08:50:00',
    building: 'その他',
    floor: '屋外',
    locationDetail: '',
    itemStatus: 'ARRIVED',
    isHidden: false,
    itemDescription: '中庭のベンチに置いてあった',
    storageDeadline: '2027-11-24T23:59:00',
    postImageUrls: [unsplash('1775354067433-fd1f0720accd')],
  },
  {
    postId: 15,
    itemName: 'キャップ（ベージュ）',
    itemCategory: '衣類',
    foundAt: '2026-11-22T19:00:00',
    building: 'その他',
    floor: '屋外',
    locationDetail: '',
    itemStatus: 'ARRIVED',
    isHidden: false,
    itemDescription: '前に白い文字の刺しゅうがある',
    storageDeadline: '2027-11-21T23:59:00',
    postImageUrls: [unsplash('1759012036404-975090ca1f9a')],
  },
  {
    postId: 16,
    itemName: '黒いジャケット',
    itemCategory: '衣類',
    foundAt: '2026-11-19T18:30:00',
    building: 'その他',
    floor: '屋外',
    locationDetail: '',
    itemStatus: 'ARRIVED',
    isHidden: true, // 12/02: 管理者に非表示にされた投稿（一覧に出ないこと・G017 で申請ボタンが出ないことの確認用。仮のデータ）
    itemDescription: '',
    storageDeadline: '2027-11-18T23:59:00',
    postImageUrls: [unsplash('1773259592395-144b30949978')],
  },
]
