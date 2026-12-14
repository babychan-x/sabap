package com.sabap.backend.dto;

/**
 * 管理者のログインに成功したときに返す JSON（H-1）。
 * フロントの仮データ（frontend-admin の api/auth.js の loginAdmin）と同じ { adminName } の形（admins.name）。
 */
public record AdminLoginResponse(String adminName) {
}
