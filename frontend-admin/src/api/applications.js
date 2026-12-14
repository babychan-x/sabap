import { apiFetch, USE_MOCK, wait } from './client'
import { mockApplicationItems } from '../mock/applicationItems'

// I-1 受け取り申請のある落とし物の一覧（G049。12/05 追加）
// GET /api/admin/applications（パスは内部設計書 第7章の仮）
// 返す値: 落とし物の配列（項目名は mock/applicationItems.js の先頭）。並び順は設計書に記載なし（いまは拾得日時の新しい順。仮）
export async function getApplicationItems() {
  if (USE_MOCK) {
    await wait(300)
    return [...mockApplicationItems].sort((a, b) => b.foundAt.localeCompare(a.foundAt))
  }

  return apiFetch('/api/admin/applications')
}

// G050 の表示確認用データ（仮）。画像は学生側の既存モックと同じ Unsplash のサンプルを使用する。
// 12/13: 項目名を DB の列が分かる名前にそろえた（名前は仮。API の JSON はバックエンドと合わせる）:
//   item（落とし物）: api/posts.js と同じ名前（postId・itemName・itemCategory・foundAt・building・floor・locationDetail・itemStatus・itemDescription・storageDeadline・postImageUrls）
//   applications（申請）:
//     applicationId        申請ID ← applications.application_id（前は id）
//     applicationStatus    申請状況（PENDING など） ← applications.application_status（前は status）
//     email・nickname      申請した学生 ← users.email・nickname
//     lostDetail           落としたときの詳細 ← applications.lost_detail（前は detail）
//     itemFeatures         落とし物の特徴 ← applications.item_features（前は feature）
//     applicationImageUrls 申請の写真 ← application_images.image_path（前は photos）
const walletPhotos = ['1579014134953-1580d7f123f3', '1531190260877-c8d11eb5afaf'].map(
  (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`,
)

const mockDetail = {
  item: {
    postId: 1,
    itemName: '黒い折り畳み財布',
    itemCategory: '財布',
    foundAt: '2026-10-13T16:00:00',
    building: '1号館',
    floor: '1階',
    locationDetail: '',
    itemStatus: 'ARRIVED',
    itemDescription: '',
    storageDeadline: '2027-10-12T23:59:00',
    postImageUrls: walletPhotos,
  },
  applications: [
    {
      applicationId: 1,
      applicationStatus: 'PENDING',
      email: 'ringo@example.com',
      nickname: 'りんご',
      lostDetail: '15:30頃、1号館の演習室で講義を受けていました。休憩時間に財布を出したので、机の上に置いたまま退出したかもしれません。',
      itemFeatures: '黒色の二つ折り財布で、角に少し擦れがあります。',
      applicationImageUrls: [...walletPhotos, ...walletPhotos],
    },
    {
      applicationId: 2,
      applicationStatus: 'PENDING',
      email: 'utaro@example.com',
      nickname: 'うたろう',
      lostDetail: '午後の講義が終わって1号館を出たあとに、財布がないことに気付きました。',
      itemFeatures: '黒い折り畳み財布で、内側に小さな傷があります。',
      applicationImageUrls: [],
    },
  ],
}

// I-2（仮）。URL と返却データの形は、バックエンドの実装に合わせて確認する。
export async function getApplicationDetail(itemId) {
  if (USE_MOCK) {
    await wait(200)
    if (itemId !== '1') throw new Error('NOT_FOUND')
    return mockDetail
  }

  return apiFetch(`/api/admin/applications/${encodeURIComponent(itemId)}`)
}

// I-3・I-4。承認（decision = 'approve'）・却下（'reject'）。
// 本物: POST /api/admin/applications/{applicationId}/approve か /reject（12/14 バックエンド作成）。
//   エラーのコードはモックと同じ（APPLICATION_NOT_PENDING・APPROVAL_NOT_ALLOWED・NOT_FOUND）
// モック: 更新は開発サーバーのモック内だけに保持する。
export async function updateApplicationDecision(itemId, applicationId, decision) {
  if (!USE_MOCK) {
    const action = decision === 'reject' ? 'reject' : 'approve'
    await apiFetch(`/api/admin/applications/${encodeURIComponent(applicationId)}/${action}`, { method: 'POST' })
    return
  }

  await wait(200)
  const application = itemId === '1'
    ? mockDetail.applications.find((application) => application.applicationId === applicationId)
    : undefined
  if (!application) throw new Error('NOT_FOUND')
  if (application.applicationStatus !== 'PENDING') throw new Error('APPLICATION_NOT_PENDING')

  if (decision === 'reject') {
    application.applicationStatus = 'REJECTED'
    return
  }

  const alreadyApproved = mockDetail.applications.some(({ applicationStatus }) => applicationStatus === 'APPROVED')
  const unavailable = ['RETURNED', 'DISPOSED'].includes(mockDetail.item.itemStatus) // 受け渡し済み・処分済み
  if (alreadyApproved || unavailable) throw new Error('APPROVAL_NOT_ALLOWED')

  const deadline = new Date()
  deadline.setDate(deadline.getDate() + 7)
  application.pickupDeadline = deadline.toISOString()
  application.applicationStatus = 'APPROVED'
}
