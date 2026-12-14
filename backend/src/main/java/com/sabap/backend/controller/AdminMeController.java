package com.sabap.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.AdminDtos;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.service.AdminAuthService;

/**
 * 管理者の「自分の情報」の API（窓口）。フロント（frontend-admin）の api/me.js が、ここに頼みに来る。
 *
 * 12/14 作成。H-7。
 */
@RestController
@RequestMapping("/api/admin/me")
public class AdminMeController {

    private final AdminAuthService adminAuthService;

    public AdminMeController(AdminAuthService adminAuthService) {
        this.adminAuthService = adminAuthService;
    }

    /**
     * H-7 自分の情報（G048 ホーム、G055・G057 の権限の確認）: GET /api/admin/me
     * 成功 200: { "adminName": "…", "email": "…", "role": "OWNER" }
     * ログインしていない・無効化された 401: NOT_LOGGED_IN
     */
    @GetMapping
    public ResponseEntity<?> me(@SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        return adminAuthService.findActive(adminId)
                .<ResponseEntity<?>>map(a -> ResponseEntity.ok(new AdminDtos.Me(a.getName(), a.getEmail(), a.getRole())))
                .orElseGet(ErrorResponse::notLoggedIn);
    }
}
