package com.sabap.backend.controller;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.MailDtos;
import com.sabap.backend.entity.Admin;
import com.sabap.backend.service.AdminAccountMailService;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.ApiException;

/**
 * 管理者のパスワード再設定・招待・招待からの登録の API（窓口。12/17 作成）。
 * フロント（frontend-admin）の api/auth.js・api/invitations.js が、ここに頼みに来る。中身は AdminAccountMailService。
 *
 *   H-2 POST /api/admin/password-reset/mail          { email }                     → 204
 *   H-3 GET  /api/admin/password-reset/verify?token=                              → 204
 *   H-4 POST /api/admin/password-reset               { token, password }           → 204
 *   H-5 GET  /api/admin/signup/verify?token=                                      → 200 { email }
 *   H-6 POST /api/admin/signup                       { token, adminName, password } → 204
 *   L-1 POST /api/admin/invitations                  { email }（管理責任者だけ）     → 201 { email, expiresAt }
 *
 * L-1 だけログインが必要（401 NOT_LOGGED_IN）。ほかはログインしていなくても使える。
 * エラー: INVALID_INPUT（400）・LINK_INVALID・LINK_USED・LINK_EXPIRED（400。無効・使用済み・期限切れ）・FORBIDDEN（403）・ALREADY_REGISTERED（409）・MAIL_SEND_FAILED（500）
 */
@RestController
@RequestMapping("/api/admin")
public class AdminAccountMailController {

    private final AdminAccountMailService service;
    private final AdminAuthService adminAuthService;

    public AdminAccountMailController(AdminAccountMailService service, AdminAuthService adminAuthService) {
        this.service = service;
        this.adminAuthService = adminAuthService;
    }

    @PostMapping("/password-reset/mail")
    public ResponseEntity<Void> sendResetMail(@RequestBody(required = false) MailDtos.EmailRequest body) {
        service.sendResetMail(body == null ? null : body.email());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/password-reset/verify")
    public ResponseEntity<Void> verifyReset(@RequestParam(required = false) String token) {
        service.verifyReset(token);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/password-reset")
    public ResponseEntity<Void> resetPassword(@RequestBody(required = false) MailDtos.ResetPasswordRequest body) {
        service.resetPassword(body == null ? null : body.token(), body == null ? null : body.password());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/signup/verify")
    public MailDtos.EmailResponse verifyInvite(@RequestParam(required = false) String token) {
        return new MailDtos.EmailResponse(service.verifyInvite(token));
    }

    @PostMapping("/signup")
    public ResponseEntity<Void> register(@RequestBody(required = false) MailDtos.AdminSignupRequest body) {
        MailDtos.AdminSignupRequest b = body == null ? new MailDtos.AdminSignupRequest(null, null, null) : body;
        service.registerByInvite(b.token(), b.adminName(), b.password());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/invitations")
    public ResponseEntity<MailDtos.InvitationResponse> invite(@RequestBody(required = false) MailDtos.EmailRequest body,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Admin me = adminAuthService.findActive(adminId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "NOT_LOGGED_IN", "ログインしてください。"));
        String email = body == null ? null : body.email();
        LocalDateTime expiresAt = service.invite(me, email);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new MailDtos.InvitationResponse(email == null ? null : email.strip().toLowerCase(), expiresAt));
    }
}
