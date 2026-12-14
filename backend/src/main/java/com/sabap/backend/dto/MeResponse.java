package com.sabap.backend.dto;

/**
 * F-1 自分の情報（GET /api/student/me）で返す形。フロントの mock/me.js と同じ項目名。
 *
 * @param nickname   ニックネーム     ← users.nickname
 * @param iconNumber アイコンの番号   ← users.icon_number
 *
 * 12/14 作成。
 */
public record MeResponse(String nickname, Integer iconNumber) {
}
