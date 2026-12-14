package com.sabap.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.MeResponse;
import com.sabap.backend.repository.UserRepository;

/**
 * 学生の「自分の情報」の API（窓口）。フロントの api/me.js が、ここに頼みに来る。
 *
 * 12/14 作成。F-1。
 */
@RestController
@RequestMapping("/api/student/me")
public class StudentMeController {

    private final UserRepository userRepository;

    public StudentMeController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * F-1 自分の情報（G024 マイページ）: GET /api/student/me
     * 成功 200: { "nickname": "りんご", "iconNumber": 14 }
     * ログインしていない 401: NOT_LOGGED_IN
     */
    @GetMapping
    public ResponseEntity<?> me(
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        return userRepository.findById(userId)
                .<ResponseEntity<?>>map(user -> ResponseEntity.ok(new MeResponse(user.getNickname(), user.getIconNumber())))
                .orElseGet(ErrorResponse::notLoggedIn); // セッションにはあるが、DB にいない（削除された など）
    }
}
