package com.sabap.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * E-1 申請一覧・E-2 申請の詳細（/api/student/applications）で返す形。フロントの mock/applications.js と同じ項目名。
 *
 * @param applicationId        申請ID                  ← applications.application_id
 * @param postId               申請した投稿のID         ← applications.post_id
 * @param applicationStatus    申請状況                ← applications.application_status（PENDING / APPROVED / REJECTED / EXPIRED）
 * @param isHandedOver         受け渡し済みか          ← handovers.handed_over_at に値があるか
 * @param isResultRead         結果を確認したか        ← applications.is_result_read（12/14 追加の列。結果を見ると true）
 * @param isMessageSent        感謝メッセージを送ったか ← lost_item_posts.is_message_sent
 * @param appliedAt            申請日時                ← applications.created_at
 * @param lostDetail           落としたときの詳細      ← applications.lost_detail
 * @param itemFeatures         落とし物の特徴          ← applications.item_features
 * @param pickupDeadline       受け取り期限            ← handovers.pickup_end_at（無ければ null）
 * @param pickupLocation       受け取り場所            ← 列は無い。「学生厚生課」で固定（12/14 決定）。承認済みのときだけ入れ、それ以外は空文字
 * @param canReapply           もう一度申請できるか    ← 列ではない。サーバーが計算する（G015）
 * @param post                 申請した落とし物（一覧と同じ形）。投稿が消されていたら null
 * @param applicationImageUrls 申請の写真              ← application_images.image_path（詳細 E-2 だけ。一覧では JSON に出さない）
 *
 * 12/14 作成。
 */
public record ApplicationResponse(
        Integer applicationId,
        Integer postId,
        String applicationStatus,
        @JsonProperty("isHandedOver") boolean isHandedOver,
        @JsonProperty("isResultRead") boolean isResultRead,
        @JsonProperty("isMessageSent") boolean isMessageSent,
        LocalDateTime appliedAt,
        String lostDetail,
        String itemFeatures,
        LocalDateTime pickupDeadline,
        String pickupLocation,
        boolean canReapply,
        ItemListResponse post,
        @JsonInclude(JsonInclude.Include.NON_NULL) List<String> applicationImageUrls) {
}
