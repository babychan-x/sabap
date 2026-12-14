package com.sabap.backend.controller;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.LoginSession;
import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.AdminLoginResponse;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.LoginRequest;
import com.sabap.backend.dto.PasswordChangeRequest;
import com.sabap.backend.entity.Admin;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.PasswordChangeResult;
import com.sabap.backend.service.PasswordService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/**
 * 管理者用のログイン・パスワードの API（窓口）。学生用（StudentAuthController）と同じ作り。
 * パスは内部設計書 第7章の仮（/api/admin/...）。フロント（frontend-admin）の api/auth.js が、ここに頼みに来る。
 *
 * 12/14 作成。H-1（ログイン）・H-8（パスワード変更）・H-9（ログアウト）。
 */
@RestController
@RequestMapping("/api/admin")
public class AdminAuthController {

    private final AdminAuthService adminAuthService;

    public AdminAuthController(AdminAuthService adminAuthService) {
        this.adminAuthService = adminAuthService;
    }

    /**
     * H-1 ログイン（G040）: POST /api/admin/login
     * 届く JSON : { "email": "...", "password": "..." }
     * 成功 200  : { "adminName": "..." }  ＋ cookie（JSESSIONID）でログイン状態を覚える
     * 入力の不正 400 : INVALID_INPUT（仮）／ 照合に失敗 401 : LOGIN_FAILED
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest body, HttpServletRequest request) {
        // 入力チェック（設計書 G040: メールアドレスは必須・254文字以下、パスワードは必須・8〜64文字）
        String email = body.email() == null ? "" : body.email().trim();
        String password = body.password();
        if (email.isEmpty() || email.length() > 254 || !PasswordService.isValidLength(password)) {
            return ErrorResponse.of(HttpStatus.BAD_REQUEST, "INVALID_INPUT", "メールアドレスまたはパスワードの形式が正しくありません。");
        }

        Optional<Admin> admin = adminAuthService.login(email, password);
        if (admin.isEmpty()) {
            return ErrorResponse.of(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", "メールアドレスまたはパスワードが違います。");
        }

        // ログイン状態をセッションに覚える（学生用 A-1 と同じ手順。説明は StudentAuthController）
        HttpSession session = request.getSession(true);
        request.changeSessionId();
        session.setAttribute(SessionKeys.ADMIN_ID, admin.get().getAdminId());

        return ResponseEntity.ok(new AdminLoginResponse(admin.get().getName()));
    }

    /**
     * H-8 パスワード変更（G062）: POST /api/admin/password/change
     * 届く JSON・返事は、学生用 A-8 と同じ（成功 204、NOT_LOGGED_IN・WRONG_PASSWORD・INVALID_NEW_PASSWORD）
     */
    @PostMapping("/password/change")
    public ResponseEntity<?> changePassword(@RequestBody PasswordChangeRequest body,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminId == null) {
            return ErrorResponse.notLoggedIn();
        }

        PasswordChangeResult result = adminAuthService.changePassword(adminId, body.currentPassword(), body.newPassword());
        return switch (result) {
            case CHANGED -> ResponseEntity.noContent().build();
            case WRONG_PASSWORD -> ErrorResponse.of(HttpStatus.BAD_REQUEST, "WRONG_PASSWORD", "現在のパスワードが正しくありません。");
            case INVALID_NEW_PASSWORD -> ErrorResponse.of(HttpStatus.BAD_REQUEST, "INVALID_NEW_PASSWORD",
                    "新しいパスワードは半角英字・数字を含む8〜64文字で入力してください。");
            case ACCOUNT_NOT_FOUND -> ErrorResponse.notLoggedIn();
        };
    }

    /**
     * H-9 ログアウト（G064）: POST /api/admin/logout
     * 成功 204（中身なし）。学生用 A-9 と同じ（もともとログインしていなくても 204）
     */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        LoginSession.logout(request, SessionKeys.ADMIN_ID);
        return ResponseEntity.noContent().build();
    }
}
