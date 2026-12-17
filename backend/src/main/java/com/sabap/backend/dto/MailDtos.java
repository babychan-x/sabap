package com.sabap.backend.dto;

import java.time.LocalDateTime;

/**
 * メールのリンクを使う API（A-2〜A-7・H-2〜H-6・L-1）で、送ってもらう内容・返す内容（12/17 作成）。
 * 項目名は、フロントの api/auth.js（学生用・管理者用）と api/invitations.js が送っている名前と同じ。
 */
public final class MailDtos {

    private MailDtos() {
    }

    /** A-2・A-5・H-2・L-1: { email } */
    public record EmailRequest(String email) {
    }

    /** A-4 学生の新規登録: { token, nickname, password, icon（アイコンの番号 1〜24） } */
    public record StudentSignupRequest(String token, String nickname, String password, Integer icon) {
    }

    /** A-7・H-4 パスワード再設定: { token, password } */
    public record ResetPasswordRequest(String token, String password) {
    }

    /** H-6 管理者の新規登録: { token, adminName, password } */
    public record AdminSignupRequest(String token, String adminName, String password) {
    }

    /** A-3・H-5 リンクを確かめた結果: { email }（登録するメールアドレス。画面に出す） */
    public record EmailResponse(String email) {
    }

    /** L-1 招待した結果: { email, expiresAt } */
    public record InvitationResponse(String email, LocalDateTime expiresAt) {
    }
}
