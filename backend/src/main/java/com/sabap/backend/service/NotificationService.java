package com.sabap.backend.service;

import java.util.Map;

import org.springframework.stereotype.Service;

import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.entity.Notification;
import com.sabap.backend.repository.NotificationRepository;

/**
 * 学生への通知（notifications）を作る係。管理者の操作（承認・却下など）や、定時バッチから使う。
 *
 * title・message の列は空にできない（NOT NULL）ので、文言を入れている。
 * 【仮】文言は、学生用の通知画面（frontend-student の StudentNotification.jsx）に出している文と同じにした。
 *       画面はいま、この列ではなく自分の文言を出している。
 *
 * 12/14 作成。（感謝メッセージの THANKS_RECEIVED は、前から StudentMessageService が作っている）
 */
@Service
public class NotificationService {

    public static final String APPLY_APPROVED = "APPLY_APPROVED";
    public static final String APPLY_REJECTED = "APPLY_REJECTED";
    public static final String APPROVAL_CANCELLED = "APPROVAL_CANCELLED";
    public static final String APPROVAL_EXPIRED = "APPROVAL_EXPIRED";
    public static final String HANDOVER_CANCELLED = "HANDOVER_CANCELLED";
    public static final String HANDOVER_COMPLETED = "HANDOVER_COMPLETED";
    public static final String STATUS_UPDATED = "STATUS_UPDATED";
    public static final String DISPOSED = "DISPOSED";

    /** 通知の種類 → { タイトル, 落とし物名のあとに続ける文 } */
    private static final Map<String, String[]> TEXTS = Map.of(
            APPLY_APPROVED, new String[] { "受け取りが承認されました", "が受け取り承認されました。" },
            APPLY_REJECTED, new String[] { "受け取りが却下されました", "が受け取り却下されました。" },
            APPROVAL_CANCELLED, new String[] { "受け取り承認が取り消されました", "の受け取り承認が取り消されました。" },
            APPROVAL_EXPIRED, new String[] { "受け取り承認が期限切れになりました", "の受け取り承認が期限切れで取り消されました。" },
            HANDOVER_CANCELLED, new String[] { "受け渡しが解除されました", "の受け渡しが解除されました。" },
            HANDOVER_COMPLETED, new String[] { "受け渡しが完了しました", "の受け渡しが完了しました。感謝メッセージを送信しましょう。" },
            STATUS_UPDATED, new String[] { "保管場所が更新されました", "の保管場所が更新されました。" },
            DISPOSED, new String[] { "処分済みになりました", "が処分済みになりました。" });

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    /** 申請した学生に、その申請についての通知を1件作る */
    public void notifyApplicant(Application application, LostItemPost post, String type) {
        notifyApplicant(application, post, type, "");
    }

    /**
     * 同じく、本文の最後に1文を足す。
     * 例: 処分済みで申請が期限切れになったときは、処分済みの通知に「申請は期限切れになりました。」を足す
     *     （要件定義書 通知機能: 重複して通知しない）
     */
    public void notifyApplicant(Application application, LostItemPost post, String type, String extra) {
        String[] text = TEXTS.get(type);
        Notification n = new Notification();
        n.setUserId(application.getUserId());
        n.setPostId(post.getPostId());
        n.setApplicationId(application.getApplicationId());
        n.setNotificationType(type);
        n.setTitle(text[0]);
        n.setMessage("「" + post.getItemName() + "」" + text[1] + extra);
        notificationRepository.save(n);
    }
}
