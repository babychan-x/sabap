import { apiFetch, USE_MOCK, wait } from './client'
import { getMe } from './me'

// L-1（仮）。モックでは送信結果だけを返し、実際のメールは送らない。
export async function sendAdminInvitation(email) {
  if (!USE_MOCK) return apiFetch('/api/admin/invitations', { method: 'POST', json: { email } })

  const admin = await getMe()
  if (admin.role !== 'OWNER') throw new Error('FORBIDDEN')
  await wait(300)
  if (email.toLowerCase() === admin.email.toLowerCase()) throw new Error('ALREADY_REGISTERED')
}
