package com.sabap.backend.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/**
 * セッション（ログイン状態）の後片付け。学生用（A-9）と管理者用（H-9）のログアウトで共通に使う。
 *
 * 12/14 作成。
 */
public final class LoginSession {

    private LoginSession() {
    }

    /**
     * ログアウト: セッションから、指定したログインの印（SessionKeys.STUDENT_USER_ID か ADMIN_ID）を消す。
     * もう片方のログイン（開発中は学生用と管理者用が同じセッションを使う）が残っていなければ、セッションごと捨てる。
     * もともとログインしていなくても、何もせずに終わる（エラーにしない）。
     */
    public static void logout(HttpServletRequest request, String sessionKey) {
        HttpSession session = request.getSession(false); // false: セッションが無ければ作らない
        if (session == null) {
            return;
        }
        session.removeAttribute(sessionKey);
        boolean noOneLoggedIn = session.getAttribute(SessionKeys.STUDENT_USER_ID) == null
                && session.getAttribute(SessionKeys.ADMIN_ID) == null;
        if (noOneLoggedIn) {
            session.invalidate(); // セッションを捨てる（サーバーのメモリからも消える）
        }
    }
}
