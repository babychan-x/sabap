import { apiFetch, USE_MOCK, wait } from './client'

// G050 の表示確認用データ（仮）。画像は学生側の既存モックと同じ Unsplash のサンプルを使用する。
const walletPhotos = ['1579014134953-1580d7f123f3', '1531190260877-c8d11eb5afaf'].map(
  (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`,
)

const mockDetail = {
  item: {
    name: '黒い折り畳み財布',
    category: '財布',
    foundDateTime: '2026/10/13 16:00',
    foundPlace: '1号館',
    storageStatus: '学生厚生到着済み',
    storageNote: '窓口で保管中',
    feature: '',
    storageDeadline: '2027/10/12 23:59',
    photos: walletPhotos,
  },
  applications: [
    {
      id: 1,
      email: 'ringo@example.com',
      nickname: 'りんご',
      detail: '15:30頃、1号館の演習室で講義を受けていました。休憩時間に財布を出したので、机の上に置いたまま退出したかもしれません。',
      feature: '黒色の二つ折り財布で、角に少し擦れがあります。',
      photos: [...walletPhotos, ...walletPhotos],
    },
    {
      id: 2,
      email: 'utaro@example.com',
      nickname: 'うたろう',
      detail: '午後の講義が終わって1号館を出たあとに、財布がないことに気付きました。',
      feature: '黒い折り畳み財布で、内側に小さな傷があります。',
      photos: [],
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
