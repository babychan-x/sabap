package com.sabap.backend.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.dto.NotificationResponse;
import com.sabap.backend.entity.Notification;
import com.sabap.backend.repository.NotificationRepository;
import com.sabap.backend.service.PostViewService;

/**
 * 学生の通知の API（窓口）。フロントの api/notifications.js が、ここに頼みに来る。
 * どれも、ログインしていないと 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。C-1（一覧）・C-2（既読にする）。
 * 通知の行は、ほかの API（感謝メッセージ D-3、管理者の承認・却下など）が作る。
 */
@RestController
@RequestMapping("/api/student/notifications")
public class StudentNotificationController {

    private final NotificationRepository notificationRepository;
    private final PostViewService postViewService;

    public StudentNotificationController(NotificationRepository notificationRepository, PostViewService postViewService) {
        this.notificationRepository = notificationRepository;
        this.postViewService = postViewService;
    }

    /**
     * C-1 通知一覧（G012）: GET /api/student/notifications
     * 成功 200: 自分あての通知の配列（新着順）。対象の落とし物（post）を付ける。
     * 非表示にされた投稿でも post を付ける（post.isHidden = true）。画面が「非表示にされている」と出す（CLAUDE.md §5）
     */
    @GetMapping
    public ResponseEntity<?> list(
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        // 発見場所の詳細は、投稿者本人のときだけ入れる（12/17。申請者への通知には入れない）
        Map<Integer, ItemListResponse> posts = postViewService.itemsByIdForStudent(
                notifications.stream().map(Notification::getPostId).distinct().toList(), userId);
        return ResponseEntity.ok(notifications.stream()
                .map(n -> NotificationResponse.from(n, posts.get(n.getPostId())))
                .toList());
    }

    /**
     * C-2 通知を既読にする（G012 イベント2）: PATCH /api/student/notifications/{notificationId}/read
     * 成功 204。無い・自分あてではない 404: NOT_FOUND
     */
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<?> markRead(@PathVariable Integer notificationId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<Notification> found = notificationRepository.findById(notificationId)
                .filter(n -> userId.equals(n.getUserId()));
        if (found.isEmpty()) {
            return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "通知が見つかりません。");
        }
        Notification notification = found.get();
        if (!notification.isRead()) {
            notification.setRead(true);
            notificationRepository.save(notification);
        }
        return ResponseEntity.noContent().build();
    }
}
