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
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.LoginRequest;
import com.sabap.backend.dto.PasswordChangeRequest;
import com.sabap.backend.dto.StudentLoginResponse;
import com.sabap.backend.entity.User;
import com.sabap.backend.service.PasswordChangeResult;
import com.sabap.backend.service.PasswordService;
import com.sabap.backend.service.StudentAuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/**
 * 学生用のログイン・パスワードの API（窓口）。
 * パスは内部設計書 第7章の仮（/api/student/...）。フロントの api/auth.js が、ここに頼みに来る。
 *
 * 12/14 作成。A-1（ログイン）・A-8（パスワード変更）・A-9（ログアウト）。
 */
@RestController
@RequestMapping("/api/student")
public class StudentAuthController {

    private final StudentAuthService studentAuthService;

    public StudentAuthController(StudentAuthService studentAuthService) {
        this.studentAuthService = studentAuthService;
    }

    /**
     * A-1 ログイン（G001）: POST /api/student/login
     * 届く JSON : { "email": "...", "password": "..." }
     * 成功 200  : { "nickname": "りんご" }  ＋ cookie（JSESSIONID）でログイン状態を覚える
     * 入力の不正 400 : { "code": "INVALID_INPUT", ... }（仮）
     * 照合に失敗 401 : { "code": "LOGIN_FAILED", ... }（メール・パスワードのどちらが違うかは区別しない）
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest body, HttpServletRequest request) {
        // 入力チェック（設計書 G001: メールアドレスは必須・254文字以下、パスワードは必須・8〜64文字）。
        // フロントでもチェックしているが、フロントを通らずに直接送られても困らないように、サーバーでもする
        String email = body.email() == null ? "" : body.email().trim();
        String password = body.password();
        if (email.isEmpty() || email.length() > 254 || !PasswordService.isValidLength(password)) {
            return ErrorResponse.of(HttpStatus.BAD_REQUEST, "INVALID_INPUT", "メールアドレスまたはパスワードの形式が正しくありません。");
        }

        Optional<User> user = studentAuthService.login(email, password);
        if (user.isEmpty()) {
            return ErrorResponse.of(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", "メールアドレスまたはパスワードが違います。");
        }

        // ログイン状態をセッションに覚える。
        // 1) セッションが無ければ作る（このときブラウザに JSESSIONID の cookie が渡る）
        HttpSession session = request.getSession(true);
        // 2) ログインの前後で合言葉（セッションID）を変える。ログイン前の合言葉を他人に知られていても、なりすましできないようにするため
        //    （セッション固定攻撃の対策）。中身（管理者のログイン状態など）はそのまま引き継ぐ
        request.changeSessionId();
        // 3) 「誰がログインしたか」を入れる
        session.setAttribute(SessionKeys.STUDENT_USER_ID, user.get().getUserId());

        return ResponseEntity.ok(new StudentLoginResponse(user.get().getNickname()));
    }

    /**
     * A-8 パスワード変更（G025）: POST /api/student/password/change
     * 届く JSON : { "currentPassword": "...", "newPassword": "..." }
     * 成功 204（中身なし）
     * ログインしていない 401 : { "code": "NOT_LOGGED_IN", ... }（仮）
     * 現在のパスワードが違う 400 : { "code": "WRONG_PASSWORD", ... }（12/14 学生用・管理者用でそろえた）
     * 新しいパスワードがルール違反 400 : { "code": "INVALID_NEW_PASSWORD", ... }（管理者用のフロントと同じ名前）
     *
     * @SessionAttribute: セッションから「ログイン中の学生の ID」を取り出す。無ければ null（required = false）
     */
    @PostMapping("/password/change")
    public ResponseEntity<?> changePassword(@RequestBody PasswordChangeRequest body,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }

        PasswordChangeResult result = studentAuthService.changePassword(userId, body.currentPassword(), body.newPassword());
        return switch (result) {
            case CHANGED -> ResponseEntity.noContent().build();
            case WRONG_PASSWORD -> ErrorResponse.of(HttpStatus.BAD_REQUEST, "WRONG_PASSWORD", "現在のパスワードが正しくありません。");
            case INVALID_NEW_PASSWORD -> ErrorResponse.of(HttpStatus.BAD_REQUEST, "INVALID_NEW_PASSWORD",
                    "新しいパスワードは半角英字・数字を含む8〜64文字で入力してください。");
            case ACCOUNT_NOT_FOUND -> ErrorResponse.notLoggedIn();
        };
    }

    /**
     * A-9 ログアウト（G038 イベント2: ログイン状態を破棄する）: POST /api/student/logout
     * 成功 204（中身なし）。もともとログインしていなくても 204（仮。どちらにしてもログアウトした状態になるため）
     */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        LoginSession.logout(request, SessionKeys.STUDENT_USER_ID);
        return ResponseEntity.noContent().build();
    }
}
