package com.sabap.backend.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.MessageSendRequest;
import com.sabap.backend.service.StudentMessageService;
import com.sabap.backend.service.StudentMessageService.SendOutcome;

/**
 * 学生の感謝メッセージの API（窓口）。フロントの api/messages.js が、ここに頼みに来る。
 * どれも、ログインしていないと 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。D-1（一覧）・D-2（詳細）・既読にする・D-3（送信）。
 */
@RestController
@RequestMapping("/api/student")
public class StudentMessageController {

    private final StudentMessageService studentMessageService;

    public StudentMessageController(StudentMessageService studentMessageService) {
        this.studentMessageService = studentMessageService;
    }

    /**
     * D-1 メッセージ一覧（G032）: GET /api/student/messages?box=received|sent
     * 成功 200: メッセージの配列（新着順）。対象の落とし物（post）を付ける
     * box が received・sent 以外 400: INVALID_INPUT
     */
    @GetMapping("/messages")
    public ResponseEntity<?> list(@RequestParam(defaultValue = "") String box,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        if (!StudentMessageService.BOX_RECEIVED.equals(box) && !StudentMessageService.BOX_SENT.equals(box)) {
            return ErrorResponse.of(HttpStatus.BAD_REQUEST, "INVALID_INPUT", "box は received か sent にしてください。");
        }
        return ResponseEntity.ok(studentMessageService.list(userId, box));
    }

    /**
     * D-2 メッセージ詳細（G013）: GET /api/student/messages/{messageId}
     * 成功 200: 一覧と同じ形。無い・自分が送った／受け取ったメッセージではない 404: NOT_FOUND
     */
    @GetMapping("/messages/{messageId}")
    public ResponseEntity<?> detail(@PathVariable Integer messageId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        return studentMessageService.detail(userId, messageId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(StudentMessageController::notFound);
    }

    /**
     * 受け取ったメッセージを既読にする（G032 で開いたとき）: PATCH /api/student/messages/{messageId}/read
     * 【仮】設計書には無い API（フロントの api/messages.js の markMessageRead に合わせた）
     * 成功 204。無い・自分が受け取ったメッセージではない 404: NOT_FOUND
     */
    @PatchMapping("/messages/{messageId}/read")
    public ResponseEntity<?> markRead(@PathVariable Integer messageId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        if (!studentMessageService.markRead(userId, messageId)) {
            return notFound();
        }
        return ResponseEntity.noContent().build();
    }

    /**
     * D-3 感謝メッセージの送信（G036 → G037）: POST /api/student/applications/{applicationId}/message
     * 届く JSON : { "messageBody": "…" }（1〜140文字。設計書 G036）
     * 成功 201  : { "messageId": 12 }
     * 本文が空・140文字より長い 400: INVALID_INPUT
     * 申請が無い・自分の申請ではない 404: NOT_FOUND
     * まだ受け渡していない 409: NOT_HANDED_OVER ／ もう送った 409: ALREADY_SENT
     */
    @PostMapping("/applications/{applicationId}/message")
    public ResponseEntity<?> send(@PathVariable Integer applicationId, @RequestBody MessageSendRequest body,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        String messageBody = body.messageBody();
        if (messageBody == null || messageBody.isBlank() || messageBody.length() > 140) {
            return ErrorResponse.of(HttpStatus.BAD_REQUEST, "INVALID_INPUT", "メッセージは1〜140文字で入力してください。");
        }

        SendOutcome outcome = studentMessageService.send(userId, applicationId, messageBody);
        return switch (outcome.result()) {
            case SENT -> ResponseEntity.status(HttpStatus.CREATED).body(Map.of("messageId", outcome.messageId()));
            case NOT_FOUND -> ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "申請が見つかりません。");
            case NOT_HANDED_OVER -> ErrorResponse.of(HttpStatus.CONFLICT, "NOT_HANDED_OVER", "まだ受け渡しが終わっていません。");
            case ALREADY_SENT -> ErrorResponse.of(HttpStatus.CONFLICT, "ALREADY_SENT", "感謝メッセージは送信済みです。");
        };
    }

    private static ResponseEntity<ErrorResponse> notFound() {
        return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "メッセージが見つかりません。");
    }
}
