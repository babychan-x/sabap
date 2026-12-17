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
 * 12/17: 通知の種類（notification_type）と文（title・message）を、VPS の DB に入っているお試しデータに合わせた。
 *   承認・却下 → APPLICATION_RESULT（どちらも同じ種類。title で見分ける）
 *   受け取り期限切れ → APPLICATION_EXPIRED
 *   感謝メッセージ → MESSAGE_RECEIVED（StudentMessageService が作る。種類の名前はここの定数を使う）
 *   message は「落とし物名 + 文」（例: 青い傘の受け取り申請が承認されました。）。学生用の通知画面（G012）は、この message をそのまま出す。
 * 【仮】DB のお試しデータに無い種類（承認の取消・受け渡しの解除・受け渡し完了・保管場所の更新・処分済み）は、
 *   前からの名前と文のまま（文の形だけ、お試しデータに合わせて「」を外した）。
 *
 * 12/14 作成。
 */
@Service
public class NotificationService {

    // 呼び出す側が使う「どの出来事か」の名前（DB に入る種類の名前とは、承認・却下・期限切れだけ違う）
    public static final String APPLY_APPROVED = "APPLY_APPROVED";
    public static final String APPLY_REJECTED = "APPLY_REJECTED";
    public static final String APPROVAL_CANCELLED = "APPROVAL_CANCELLED";
    public static final String APPROVAL_EXPIRED = "APPROVAL_EXPIRED";
    public static final String HANDOVER_CANCELLED = "HANDOVER_CANCELLED";
    public static final String HANDOVER_COMPLETED = "HANDOVER_COMPLETED";
    public static final String STATUS_UPDATED = "STATUS_UPDATED";
    public static final String DISPOSED = "DISPOSED";

    /** 感謝メッセージの通知の種類と文（DB のお試しデータと同じ。StudentMessageService が使う） */
    public static final String MESSAGE_RECEIVED = "MESSAGE_RECEIVED";
    public static final String MESSAGE_RECEIVED_TITLE = "感謝メッセージが届きました";
    public static final String MESSAGE_RECEIVED_TAIL = "の感謝メッセージが届きました。";

    /** DB に入れる { 種類, タイトル, 落とし物名のあとに続ける文 } */
    private record Text(String type, String title, String tail) {}

    /** 出来事 → DB に入れる種類と文 */
    private static final Map<String, Text> TEXTS = Map.of(
            APPLY_APPROVED, new Text("APPLICATION_RESULT", "申請が承認されました", "の受け取り申請が承認されました。"),
            APPLY_REJECTED, new Text("APPLICATION_RESULT", "申請が却下されました", "の受け取り申請が却下されました。"),
            APPROVAL_CANCELLED, new Text(APPROVAL_CANCELLED, "受け取り承認が取り消されました", "の受け取り承認が取り消されました。"),
            APPROVAL_EXPIRED, new Text("APPLICATION_EXPIRED", "受け取り期限が過ぎました", "の受け取り期限が過ぎました。"),
            HANDOVER_CANCELLED, new Text(HANDOVER_CANCELLED, "受け渡しが解除されました", "の受け渡しが解除されました。"),
            HANDOVER_COMPLETED, new Text(HANDOVER_COMPLETED, "受け渡しが完了しました", "の受け渡しが完了しました。感謝メッセージを送信しましょう。"),
            STATUS_UPDATED, new Text(STATUS_UPDATED, "保管場所が更新されました", "の保管場所が更新されました。"),
            DISPOSED, new Text(DISPOSED, "処分済みになりました", "が処分済みになりました。"));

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
        Text text = TEXTS.get(type);
        Notification n = new Notification();
        n.setUserId(application.getUserId());
        n.setPostId(post.getPostId());
        n.setApplicationId(application.getApplicationId());
        n.setNotificationType(text.type());
        n.setTitle(text.title());
        n.setMessage(post.getItemName() + text.tail() + extra);
        notificationRepository.save(n);
    }
}
