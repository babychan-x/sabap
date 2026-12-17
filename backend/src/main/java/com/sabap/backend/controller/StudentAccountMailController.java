package com.sabap.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sabap.backend.dto.MailDtos;
import com.sabap.backend.service.StudentAccountMailService;

/**
 * 学生の新規登録・パスワード再設定の API（窓口。12/17 作成）。フロントの api/auth.js が、ここに頼みに来る。
 * ログインしていなくても使える。中身は StudentAccountMailService。
 *
 *   A-2 POST /api/student/signup/mail              { email }                       → 204
 *   A-3 GET  /api/student/signup/verify?token=                                     → 200 { email }
 *   A-4 POST /api/student/signup                   { token, nickname, password, icon } → 204
 *   A-5 POST /api/student/password-reset/mail      { email }                       → 204
 *   A-6 GET  /api/student/password-reset/verify?token=                             → 204
 *   A-7 POST /api/student/password-reset           { token, password }             → 204
 *
 * エラー: INVALID_INPUT（400）・INVALID_DOMAIN（400。A-2 だけ）・LINK_INVALID・LINK_USED・LINK_EXPIRED（400。リンクが無効・使用済み・期限切れ）
 */
@RestController
@RequestMapping("/api/student")
public class StudentAccountMailController {

    private final StudentAccountMailService service;

    public StudentAccountMailController(StudentAccountMailService service) {
        this.service = service;
    }

    @PostMapping("/signup/mail")
    public ResponseEntity<Void> sendRegisterMail(@RequestBody(required = false) MailDtos.EmailRequest body) {
        service.sendRegisterMail(body == null ? null : body.email());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/signup/verify")
    public MailDtos.EmailResponse verifyRegister(@RequestParam(required = false) String token) {
        return new MailDtos.EmailResponse(service.verifyRegister(token));
    }

    @PostMapping("/signup")
    public ResponseEntity<Void> register(@RequestBody(required = false) MailDtos.StudentSignupRequest body) {
        MailDtos.StudentSignupRequest b = body == null ? new MailDtos.StudentSignupRequest(null, null, null, null) : body;
        service.register(b.token(), b.nickname(), b.password(), b.icon());
        return ResponseEntity.noContent().build();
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
}
