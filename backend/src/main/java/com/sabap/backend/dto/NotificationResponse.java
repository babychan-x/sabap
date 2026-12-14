package com.sabap.backend.dto;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.sabap.backend.entity.Notification;

/**
 * C-1 通知一覧（GET /api/student/notifications）で返す1件分の形。フロントの mock/notifications.js と同じ項目名。
 *
 * @param notificationId   通知ID           ← notifications.notification_id
 * @param notificationType 通知の種類       ← notifications.notification_type（APPLY_APPROVED など。値は G012 の NOTIFICATION_TYPES）
 * @param isRead           既読か           ← notifications.is_read
 * @param createdAt        通知日時         ← notifications.created_at
 * @param postId           対象の投稿ID     ← notifications.post_id
 * @param applicationId    開く申請のID     ← notifications.application_id（無ければ null）
 * @param messageId        開くメッセージのID ← notifications.message_id（無ければ null）
 * @param post             対象の落とし物（一覧と同じ形）。投稿が消されていたら null
 *
 * ※ notifications.title・message（題名・本文）は返さない。画面が種類ごとに文を作るため。
 *
 * 12/14 作成。
 */
public record NotificationResponse(
        Integer notificationId,
        String notificationType,
        @JsonProperty("isRead") boolean isRead,
        LocalDateTime createdAt,
        Integer postId,
        Integer applicationId,
        Integer messageId,
        ItemListResponse post) {

    public static NotificationResponse from(Notification n, ItemListResponse post) {
        return new NotificationResponse(n.getNotificationId(), n.getNotificationType(), n.isRead(), n.getCreatedAt(),
                n.getPostId(), n.getApplicationId(), n.getMessageId(), post);
    }
}
