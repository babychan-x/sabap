package com.sabap.backend.dto;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.sabap.backend.entity.Notification;

/**
 * C-1 通知一覧（GET /api/student/notifications）で返す1件分の形。フロントの mock/notifications.js と同じ項目名。
 *
 * @param notificationId   通知ID           ← notifications.notification_id
 * @param notificationType 通知の種類       ← notifications.notification_type（APPLICATION_RESULT など。値は NotificationService と G012 の NOTIFICATION_TYPES）
 * @param title            通知の題名       ← notifications.title
 * @param message          通知の本文       ← notifications.message（落とし物名が入っているので、非表示にされた投稿では null）
 * @param isRead           既読か           ← notifications.is_read
 * @param createdAt        通知日時         ← notifications.created_at
 * @param postId           対象の投稿ID     ← notifications.post_id
 * @param applicationId    開く申請のID     ← notifications.application_id（無ければ null）
 * @param messageId        開くメッセージのID ← notifications.message_id（無ければ null）
 * @param post             対象の落とし物（一覧と同じ形）。投稿が消されていたら null
 *
 * 12/17: title・message も返すようにした（画面は message をそのまま出す。DB に入っている文と画面をそろえるため）。
 *   管理者に非表示にされた投稿の通知は、落とし物名を出さないように message を null にする（画面は「非表示にされた投稿」と出す）。
 *
 * 12/14 作成。
 */
public record NotificationResponse(
        Integer notificationId,
        String notificationType,
        String title,
        String message,
        @JsonProperty("isRead") boolean isRead,
        LocalDateTime createdAt,
        Integer postId,
        Integer applicationId,
        Integer messageId,
        ItemListResponse post) {

    public static NotificationResponse from(Notification n, ItemListResponse post) {
        boolean hidden = post != null && post.isHidden();
        return new NotificationResponse(n.getNotificationId(), n.getNotificationType(), n.getTitle(),
                hidden ? null : n.getMessage(), n.isRead(), n.getCreatedAt(),
                n.getPostId(), n.getApplicationId(), n.getMessageId(), post);
    }
}
