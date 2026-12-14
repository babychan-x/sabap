package com.sabap.backend.dto;

/**
 * 学生のログインに成功したときに返す JSON（A-1）。
 * フロントの仮データ（api/auth.js の loginStudent）と同じ { nickname } の形。
 * パスワード（password_hash）は、絶対に返さない。
 */
public record StudentLoginResponse(String nickname) {
}
