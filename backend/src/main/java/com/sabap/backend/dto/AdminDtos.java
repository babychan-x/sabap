package com.sabap.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonUnwrapped;

/**
 * 管理者用の API（frontend-admin）で返す形をまとめたもの。
 * 項目名は、管理者用の画面の仮データ（frontend-admin/src/api/*.js の先頭のコメント）と同じにした。
 * 落とし物の項目は、学生用と同じ ItemListResponse（postId・itemName・…・postImageUrls）を使う。
 *
 * isRead（管理者が詳細を見たか）: 12/14 チームで「未読マークは、いまは作らない」と決めたので、いつも true を返す
 *   （画面で未読マークが出ないようにするため。列も無い）。
 *
 * 12/14 作成。
 */
public final class AdminDtos {

    private AdminDtos() {
    }

    /** 未読マークを出さないための値（上の説明） */
    public static final boolean ALWAYS_READ = true;

    /**
     * H-7 自分の情報（GET /api/admin/me）。
     * @param adminName 氏名 ← admins.name
     * @param email     メールアドレス ← admins.email
     * @param role      権限 ← admins.role（OWNER = 管理責任者 / ADMIN）。招待（G055）・無効化（G057）の画面が使う
     */
    public record Me(String adminName, String email, String role) {
    }

    /**
     * M-1 投稿一覧・M-2 投稿の詳細（/api/admin/items）。落とし物の項目 ＋ isRead。
     */
    public record Item(@JsonUnwrapped ItemListResponse item, @JsonProperty("isRead") boolean isRead) {
    }

    /**
     * I-1 受け取り申請のある落とし物の一覧（GET /api/admin/applications）。落とし物の項目 ＋ 申請の件数。
     * @param applicationCount この落とし物への受け取り申請の件数 ← applications の行数
     */
    public record ApplicationItem(@JsonUnwrapped ItemListResponse item, long applicationCount) {
    }

    /**
     * I-2 申請の詳細（GET /api/admin/applications/{postId}）。落とし物と、その落とし物への申請すべて。
     */
    public record ApplicationDetail(ItemListResponse item, List<ApplicationEntry> applications) {
    }

    /**
     * I-2 の申請1件分。
     * @param applicationId        申請ID            ← applications.application_id
     * @param applicationStatus    申請状況          ← applications.application_status
     * @param email                申請した学生      ← users.email
     * @param nickname             申請した学生      ← users.nickname
     * @param lostDetail           落としたときの詳細 ← applications.lost_detail
     * @param itemFeatures         落とし物の特徴    ← applications.item_features
     * @param applicationImageUrls 申請の写真        ← application_images.image_path
     * @param appliedAt            申請日時          ← applications.created_at
     * @param pickupDeadline       受け取り期限      ← handovers.pickup_end_at（承認済みのとき。無ければ null）
     */
    public record ApplicationEntry(Integer applicationId, String applicationStatus, String email, String nickname,
            String lostDetail, String itemFeatures, List<String> applicationImageUrls, LocalDateTime appliedAt,
            LocalDateTime pickupDeadline) {
    }

    /**
     * J-1 メッセージ一覧・J-2 メッセージの詳細（/api/admin/messages）。
     * @param messageId      メッセージID ← messages.message_id
     * @param senderNickname 送った学生   ← users.nickname（messages → handovers → applications.user_id）
     * @param messageBody    本文         ← messages.message
     * @param sentAt         送信日時     ← messages.sent_at
     * @param isRead         管理者が見たか（いつも true。上の説明）
     * @param senderEmail    送った学生のメールアドレス ← users.email（詳細 J-2 だけ）
     * @param item           対象の落とし物（詳細 J-2 だけ）
     */
    public record Message(Integer messageId, String senderNickname, String messageBody, LocalDateTime sentAt,
            @JsonProperty("isRead") boolean isRead,
            @JsonInclude(JsonInclude.Include.NON_NULL) String senderEmail,
            @JsonInclude(JsonInclude.Include.NON_NULL) ItemListResponse item) {
    }

    /**
     * K-1 受け渡し一覧（GET /api/admin/handovers?status=before|done）。落とし物の項目 ＋ handoverId・isRead。
     * @param handoverId     受け渡しID ← handovers.handover_id（G054 の URL に使う）
     * @param pickupDeadline 受け取り期限 ← handovers.pickup_end_at
     * @param handedOverAt   受け渡した日時 ← handovers.handed_over_at（受け渡し前は null）
     */
    public record HandoverListItem(@JsonUnwrapped ItemListResponse item, Integer handoverId,
            LocalDateTime pickupDeadline, LocalDateTime handedOverAt, @JsonProperty("isRead") boolean isRead) {
    }

    /**
     * K-2 受け渡しの詳細（GET /api/admin/handovers/{handoverId}）。
     * @param status    'before'（受け渡し前）/ 'done'（受け渡し済み）← handovers.handed_over_at が空か
     * @param item      落とし物
     * @param applicant 受け取る学生と、その申請の内容
     */
    public record HandoverDetail(String status, ItemListResponse item, Applicant applicant,
            Integer handoverId, Integer applicationId, LocalDateTime pickupDeadline, LocalDateTime handedOverAt) {
    }

    /** K-2 の申請者（nickname・email ← users、lostDetail・itemFeatures ← applications） */
    public record Applicant(String nickname, String email, String lostDetail, String itemFeatures) {
    }

    /**
     * L-2 管理者アカウントの検索（GET /api/admin/accounts?email=）。
     * @param isDisabled 無効化されているか ← admins.is_active の逆
     */
    public record Account(String email, String adminName, String role, @JsonProperty("isDisabled") boolean isDisabled) {
    }

    // ---- ここから下は、データを変える API（12/14 追加）----

    /** K-3 承認の取消で送ってもらう内容。reason は mistake（間違えて承認）か identity（本人確認できない） */
    public record CancelApprovalRequest(String reason) {
    }

    /** L-3 管理者の無効化で送ってもらう内容 */
    public record DeactivateRequest(String email) {
    }

    /** I-3・I-4・K-3 の結果: 変えたあとの申請状況 */
    public record ApplicationResult(String applicationStatus) {
    }

    /** K-4・K-5 の結果: 変えたあとの受け渡しのタブ（before か done） */
    public record HandoverResult(String status) {
    }

    /** M-3・M-4 の結果: 変えたあとの非表示か */
    public record VisibilityResult(@JsonProperty("isHidden") boolean isHidden) {
    }
}
