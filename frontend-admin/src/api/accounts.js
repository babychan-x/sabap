import { apiFetch, USE_MOCK, wait } from './client'
import { getMe } from './me'

// G057 の照会用データ（仮）。管理責任者はログイン中のモック情報を使う。
const mockAccounts = [
  { email: 'active-admin@example.ac.jp', adminName: '一般管理者（仮）', role: 'ADMIN', isDisabled: false },
  { email: 'disabled-admin@example.ac.jp', adminName: '無効化済み管理者（仮）', role: 'ADMIN', isDisabled: true },
]

async function findMockAccount(email) {
  const admin = await getMe()
  if (admin?.role !== 'OWNER') throw new Error('FORBIDDEN')
  await wait(200)
  return [admin, ...mockAccounts].find((account) => account.email.toLowerCase() === email.toLowerCase())
}

function requireActiveAdmin(account) {
  if (!account) throw new Error('NOT_FOUND')
  if (account.role === 'OWNER') throw new Error('TARGET_IS_OWNER')
  if (account.isDisabled === true) throw new Error('ALREADY_DISABLED')
  if (account.role !== 'ADMIN' || account.isDisabled !== false || !account.email || !account.adminName) {
    throw new Error('INVALID_ACCOUNT')
  }
  return account
}

// L-2（仮）。実 API の権限・状態フィールドとエラーコードはバックエンド実装時に確認する。
export async function getDeactivationTarget(email) {
  const account = requireActiveAdmin(USE_MOCK
    ? await findMockAccount(email)
    : await apiFetch('/api/admin/accounts', { query: { email } }))
  return { email: account.email, adminName: account.adminName }
}

// L-3（仮）。実 API が未実装のため、この更新はモック内だけに保持する。
export async function deactivateAdminAccount(email) {
  if (!USE_MOCK) throw new Error('DEACTIVATION_UNAVAILABLE')

  const account = requireActiveAdmin(await findMockAccount(email))
  account.isDisabled = true
}
