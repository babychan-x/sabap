package com.sabap.backend.service;

/**
 * パスワード変更（A-8・H-8）の結果。コントローラーは、これを見て返事（HTTP ステータスと code）を決める。
 */
public enum PasswordChangeResult {
    /** 変更できた */
    CHANGED,
    /** 現在のパスワードが違う → 400 WRONG_PASSWORD */
    WRONG_PASSWORD,
    /** 新しいパスワードがルールに合っていない → 400 INVALID_NEW_PASSWORD */
    INVALID_NEW_PASSWORD,
    /** セッションにはログインの印があるが、その人が DB にいない（削除された など）・管理者が無効化された → 401 NOT_LOGGED_IN */
    ACCOUNT_NOT_FOUND
}
