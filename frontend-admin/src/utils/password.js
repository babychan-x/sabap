// パスワードのルールと入力チェック（G043・G045 で使う。12/05 作成）。
// 2画面で同じものを書きそうになったので、ここにまとめた（CLAUDE.md「2回目に書きそうになったら部品にする」）。

// 設計書: 半角英字・数字を含む8〜64文字。使える記号は、画面の説明文の !@_#$%&*（学生用 G009・G025 と同じ）
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9!@_#$%&*]{8,64}$/

// 画面に出すルールの説明（外部設計書の画像 G043・G045 の文）
export const PASSWORD_RULE_TEXT = '半角英字・数字を含む8文字以上（記号 !@_#$%&* の使用可能）'

// 新しいパスワードと確認用のチェック。欄ごとのエラー文を { password, passwordConfirm } で返す（問題なければ空の {}）。
// 文言は学生用 G009 と同じ（設計書に記載なし・仮）
export function validateNewPassword(password, passwordConfirm) {
  const errors = {}
  if (!password) {
    errors.password = 'パスワードを入力してください。'
  } else if (!PASSWORD_PATTERN.test(password)) {
    errors.password = 'パスワードは半角英字・数字を含む8〜64文字で入力してください。'
  }
  if (!passwordConfirm) {
    errors.passwordConfirm = '確認用のパスワードを入力してください。'
  } else if (password && passwordConfirm !== password) {
    errors.passwordConfirm = 'パスワードが一致しません。'
  }
  return errors
}
