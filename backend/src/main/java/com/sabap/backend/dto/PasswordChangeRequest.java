package com.sabap.backend.dto;

/**
 * パスワード変更のときに、フロントから届く JSON（A-8 学生用・H-8 管理者用で同じ形）。
 * フロントの changePassword（学生用）・changeAdminPassword（管理者用）が { currentPassword, newPassword } を送る。
 * 確認用のパスワードは、フロントで一致を確かめているので送られてこない。
 */
public record PasswordChangeRequest(String currentPassword, String newPassword) {
}
