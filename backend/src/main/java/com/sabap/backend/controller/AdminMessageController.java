package com.sabap.backend.controller;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.AdminDtos;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.Handover;
import com.sabap.backend.entity.Message;
import com.sabap.backend.entity.User;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.HandoverRepository;
import com.sabap.backend.repository.MessageRepository;
import com.sabap.backend.repository.UserRepository;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.PostViewService;

/**
 * 管理者用の感謝メッセージの API（窓口）。フロント（frontend-admin）の api/messages.js が、ここに頼みに来る。
 * どれも、ログインしていない・無効化された管理者は 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。J-1（一覧）・J-2（詳細）。J-3（削除）は AdminActionController にある。
 * 送った学生は、messages → handovers → applications.user_id → users でたどる。
 */
@RestController
@RequestMapping("/api/admin/messages")
public class AdminMessageController {

    private final AdminAuthService adminAuthService;
    private final MessageRepository messageRepository;
    private final HandoverRepository handoverRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final PostViewService postViewService;

    public AdminMessageController(AdminAuthService adminAuthService, MessageRepository messageRepository,
            HandoverRepository handoverRepository, ApplicationRepository applicationRepository,
            UserRepository userRepository, PostViewService postViewService) {
        this.adminAuthService = adminAuthService;
        this.messageRepository = messageRepository;
        this.handoverRepository = handoverRepository;
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.postViewService = postViewService;
    }

    /**
     * J-1 メッセージ一覧（G051）: GET /api/admin/messages
     * 全部のメッセージを、送信日時の新しい順に返す（本文・送った学生のニックネーム・送信日時）
     */
    @GetMapping
    public ResponseEntity<?> list(@SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        return ResponseEntity.ok(toResponses(messageRepository.findAllByOrderBySentAtDesc(), false));
    }

    /**
     * J-2 メッセージの詳細（G052）: GET /api/admin/messages/{messageId}
     * 一覧の項目 ＋ senderEmail（送った学生のメールアドレス）・item（対象の落とし物）
     * 無い 404: NOT_FOUND
     */
    @GetMapping("/{messageId}")
    public ResponseEntity<?> detail(@PathVariable Integer messageId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        return messageRepository.findById(messageId)
                .<ResponseEntity<?>>map(m -> ResponseEntity.ok(toResponses(List.of(m), true).get(0)))
                .orElseGet(() -> ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "メッセージが見つかりません。"));
    }

    /** メッセージを画面に返す形にする。受け渡し・申請・学生・落とし物は、まとめて1回ずつ DB から取る */
    private List<AdminDtos.Message> toResponses(List<Message> messages, boolean withDetail) {
        if (messages.isEmpty()) {
            return List.of();
        }
        Map<Integer, Handover> handovers = handoverRepository.findAllById(
                messages.stream().map(Message::getHandoverId).distinct().toList()).stream()
                .collect(Collectors.toMap(Handover::getHandoverId, Function.identity()));
        Map<Integer, Application> applications = applicationRepository.findAllById(
                handovers.values().stream().map(Handover::getApplicationId).distinct().toList()).stream()
                .collect(Collectors.toMap(Application::getApplicationId, Function.identity()));
        Map<Integer, User> senders = userRepository.findAllById(
                applications.values().stream().map(Application::getUserId).distinct().toList()).stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity()));
        Map<Integer, ItemListResponse> items = withDetail
                ? postViewService.itemsById(applications.values().stream().map(Application::getPostId).distinct().toList())
                : Map.of();

        return messages.stream().map(m -> {
            Handover handover = handovers.get(m.getHandoverId());
            Application application = handover == null ? null : applications.get(handover.getApplicationId());
            User sender = application == null ? null : senders.get(application.getUserId());
            return new AdminDtos.Message(
                    m.getMessageId(),
                    sender == null ? "" : sender.getNickname(),
                    m.getMessage(),
                    m.getSentAt(),
                    AdminDtos.ALWAYS_READ,
                    withDetail ? (sender == null ? "" : sender.getEmail()) : null,
                    withDetail && application != null ? items.get(application.getPostId()) : null);
        }).toList();
    }
}
