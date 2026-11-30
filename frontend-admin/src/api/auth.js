// 管理者の認証まわりのAPI。画面からは、この中の関数だけを呼ぶ（fetchを画面に直接書かない）。
// USE_MOCK = true の間は、サーバーに繋がず、ダミーの返事を返す（切り替えは api/client.js）。
// バックエンドが出来たら、パスとJSONを、バックエンドと合わせて直す。
// サーバーのエラー形式（案）: { code: 'LOGIN_FAILED' } のように code を返してもらう（api/client.js が Error('コード') にする）
import { apiFetch, USE_MOCK, wait } from './client'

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
