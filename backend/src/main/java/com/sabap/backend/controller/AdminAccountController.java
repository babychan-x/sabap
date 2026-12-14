package com.sabap.backend.controller;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.AdminDtos;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.entity.Admin;
import com.sabap.backend.repository.AdminRepository;
import com.sabap.backend.service.AdminAuthService;

/**
 * 管理者アカウントの API（窓口）。フロント（frontend-admin）の api/accounts.js が、ここに頼みに来る。
 * 管理責任者（role = OWNER）だけが使える。
 *
 * 12/14 作成。L-2（検索）。L-3（無効化）は AdminActionController にある。
 */
@RestController
@RequestMapping("/api/admin/accounts")
public class AdminAccountController {

    public static final String ROLE_OWNER = "OWNER";

    private final AdminAuthService adminAuthService;
    private final AdminRepository adminRepository;

    public AdminAccountController(AdminAuthService adminAuthService, AdminRepository adminRepository) {
        this.adminAuthService = adminAuthService;
        this.adminRepository = adminRepository;
    }

    /**
     * L-2 管理者アカウントの検索（G057 無効化の入力）: GET /api/admin/accounts?email=…
     * 成功 200: { "email", "adminName", "role", "isDisabled" }
     *   管理責任者か・すでに無効かのエラー（TARGET_IS_OWNER・ALREADY_DISABLED）は、フロントがこの値を見て出す（いまのフロントの作り）
     * ログインしていない 401: NOT_LOGGED_IN ／ 管理責任者ではない 403: FORBIDDEN ／ 見つからない 404: NOT_FOUND
     * 【仮】メールアドレスは前後の空白を消して、大文字・小文字を区別して探す（学生のログインと同じ）
     */
    @GetMapping
    public ResponseEntity<?> find(@RequestParam(defaultValue = "") String email,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Optional<Admin> me = adminAuthService.findActive(adminId);
        if (me.isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        if (!ROLE_OWNER.equals(me.get().getRole())) {
            return ErrorResponse.of(HttpStatus.FORBIDDEN, "FORBIDDEN", "管理責任者だけが使えます。");
        }
        return adminRepository.findByEmail(email.trim())
                .<ResponseEntity<?>>map(a -> ResponseEntity.ok(
                        new AdminDtos.Account(a.getEmail(), a.getName(), a.getRole(), !a.isActive())))
                .orElseGet(() -> ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "管理者アカウントが見つかりません。"));
    }
}
