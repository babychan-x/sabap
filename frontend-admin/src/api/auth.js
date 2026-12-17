// 管理者の認証まわりのAPI。画面からは、この中の関数だけを呼ぶ（fetchを画面に直接書かない）。
// USE_MOCK = true の間は、サーバーに繋がず、ダミーの返事を返す（切り替えは api/client.js）。
// バックエンドが出来たら、パスとJSONを、バックエンドと合わせて直す。
// サーバーのエラー形式（案）: { code: 'LOGIN_FAILED' } のように code を返してもらう（api/client.js が Error('コード') にする）
import { apiFetch, USE_MOCK, wait } from './client'
import { PASSWORD_PATTERN } from '../utils/password'

// G062 の動作確認用（仮）。既存のログイン用モックとは独立している。
let mockCurrentPassword = 'password1'

// H-8（仮）。実 API の送信項目はバックエンド実装時に確認する。
// 失敗時の code: WRONG_PASSWORD（今のパスワードが違う。12/14 学生用 A-8 とそろえた）
export async function changeAdminPassword(currentPassword, newPassword) {
  if (!USE_MOCK) {
    await apiFetch('/api/admin/password/change', { method: 'POST', json: { currentPassword, newPassword } })
    return
  }

  await wait(300)
  if (currentPassword !== mockCurrentPassword) throw new Error('WRONG_PASSWORD')
  if (!PASSWORD_PATTERN.test(newPassword)) throw new Error('INVALID_NEW_PASSWORD')
  mockCurrentPassword = newPassword
}

// H-9（仮）。現在のモックにセッションはなく、画面遷移を確認するために成功を返す。
export async function logoutAdmin() {
  if (USE_MOCK) {
    await wait(300)
    return
  }

  await apiFetch('/api/admin/logout', { method: 'POST' })
}

// H-1 管理者ログイン（G040）
// POST /api/admin/login（パスは内部設計書 第7章の仮）
// 返す値（仮）: { adminName }（admins.name。項目名は mock/me.js と同じ）
// 失敗時: どんな理由でも code = LOGIN_FAILED
//   設計書 G040: 「メールアドレス・パスワードのどちらが誤りかは区別しない」。無効化された管理者も、同じエラーにする
export async function loginAdmin(email, password) {
  if (USE_MOCK) {
    await wait(300)
    // モック用の仮ルール（本物の判定はサーバー側）:
    //   パスワードが password1 のときだけ成功（学生用のログインのモックと同じ）。
    //   ただし disabled で始まるメールアドレスは「無効化された管理者」として失敗にする
    if (password === 'password1' && !email.startsWith('disabled')) {
      return { adminName: '管理者（仮）' }
    }
    throw new Error('LOGIN_FAILED')
  }

  try {
    return await apiFetch('/api/admin/login', { method: 'POST', json: { email, password } })
  } catch {
    // 失敗したら、理由に関係なく（通信できなかったときも）「ログインできない」にする（仮。学生用 A-1 と同じ）
    throw new Error('LOGIN_FAILED')
  }
}

// H-2 パスワード再設定メールの送信（G041）
// POST /api/admin/password-reset/mail（パスは内部設計書 第7章の仮）
// 失敗するのは、通信できなかったときなどだけ。
// ※ 登録状況（登録済み・未登録・無効化）によるエラーは返さない（11/29 チームの決定。登録状況にかかわらずメール送信完了へ進む。
//   登録済みかどうかを他人が調べられないようにするため）。サーバーも、登録状況にかかわらず成功を返す想定
//   （設計書 G041 イベント2 の「未登録・無効化された管理者の場合はエラー」は、この決定で変わった）
export async function sendResetMail(email) {
  if (USE_MOCK) {
    await wait(300)
    // モック: どんなメールアドレスでも成功にする（未登録・無効化された管理者でも、サーバーはメールを送らずに成功を返す想定）
    return
  }

  await apiFetch('/api/admin/password-reset/mail', { method: 'POST', json: { email } })
}

// H-3 再設定リンクの検証（G043 を開いたとき）
// GET /api/admin/password-reset/verify?token=（パスは内部設計書 第7章の仮）
// 失敗: code = LINK_INVALID（無効）・LINK_USED（使用済み）・LINK_EXPIRED（期限切れ） → 画面はリンクエラー（G065）へ
export async function verifyResetToken(token) {
  if (USE_MOCK) {
    await wait(300)
    // モック: token が空、または "invalid" なら無効（学生用 A-6 と同じ仮ルール）
    mockCheckLink(token)
    return
  }

  await apiFetch('/api/admin/password-reset/verify', { query: { token } })
}

// H-4 パスワード再設定の実行（G043 の「パスワードを変更する」→ G044）
// POST /api/admin/password-reset（パスは内部設計書 第7章の仮）
// 失敗時の code（仮）: LINK_INVALID・LINK_USED・LINK_EXPIRED（リンクが無効・使用済み・期限切れ）
//   使った再設定用URLを無効にするのは、サーバーの仕事（設計書 G043 イベント1）
export async function resetPassword(token, password) {
  if (USE_MOCK) {
    await wait(300)
    mockCheckLink(token)
    return
  }

  await apiFetch('/api/admin/password-reset', { method: 'POST', json: { token, password } })
}

// H-5 招待リンクの検証（G045 を開いたとき）。有効なら、招待メールの宛先のメールアドレスを返す（G046 で表示する）
// GET /api/admin/signup/verify?token=（パスは内部設計書 第7章の仮）
// 返す値（仮）: { email }
// 失敗: code = LINK_INVALID（無効）・LINK_USED（使用済み）・LINK_EXPIRED（期限切れ） → 画面はリンクエラー（G065）へ
export async function verifyInviteToken(token) {
  if (USE_MOCK) {
    await wait(300)
    // モック: token が空、または "invalid" なら無効（ほかのリンクと同じ仮ルール）。メールアドレスは仮の値
    mockCheckLink(token)
    return { email: 'new-admin@example.ac.jp' }
  }

  return apiFetch('/api/admin/signup/verify', { query: { token } })
}

// H-6 管理者の新規登録（G046 の「登録する」→ G047）
// POST /api/admin/signup（パスは内部設計書 第7章の仮）
// 送るもの: token（招待リンク）・adminName（氏名 → admins.name）・password（サーバーでハッシュ化する）
//   メールアドレスは、サーバーが招待（admin_invites）から分かるので送らない（仮）。使った招待用URLを無効にするのもサーバーの仕事
// 失敗時の code（仮）: LINK_INVALID・LINK_USED・LINK_EXPIRED（招待用URLが無効・使用済み・期限切れ）
export async function registerAdmin({ token, adminName, password }) {
  if (USE_MOCK) {
    await wait(500)
    mockCheckLink(token)
    return
  }

  await apiFetch('/api/admin/signup', { method: 'POST', json: { token, adminName, password } })
}

// ----- メールのリンクのエラー（12/17） -----
// サーバーは、リンクが使えない理由ごとに別の code を返す（期限の判定はサーバーがする）。
// 画面は linkErrorReason(err) で理由を取り出して、リンクエラー画面に { state: { reason } } で渡す。
const LINK_ERROR_REASONS = {
  LINK_INVALID: 'invalid', // 無い・新しいリンクを発行したので古いリンクは無効
  LINK_USED: 'used', // 登録・再設定が完了したリンク（再利用できない）
  LINK_EXPIRED: 'expired', // 有効期限（発行から30分）切れ
}

// リンクのエラーなら理由（'invalid' / 'used' / 'expired'）、ほかのエラー（通信できない など）なら null
export function linkErrorReason(err) {
  return LINK_ERROR_REASONS[err?.message] ?? null
}

// モック用: token が空・"invalid" なら無効、"used" なら使用済み、"expired" なら期限切れ（仮のルール）
function mockCheckLink(token) {
  if (!token || token === 'invalid') throw new Error('LINK_INVALID')
  if (token === 'used') throw new Error('LINK_USED')
  if (token === 'expired') throw new Error('LINK_EXPIRED')
}
