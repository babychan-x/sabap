package com.sabap.backend.dto;

/**
 * ログインのときに、フロントから届く JSON（A-1 学生用。管理者用 H-1 も同じ形）。
 * フロントの api/auth.js の loginStudent が { email, password } を送る。
 */
public record LoginRequest(String email, String password) {
}
