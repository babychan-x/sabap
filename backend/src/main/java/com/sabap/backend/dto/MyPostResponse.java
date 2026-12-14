package com.sabap.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.sabap.backend.entity.LostItemPost;

/**
 * G-1 自分の投稿一覧・G-2 自分の投稿の詳細（/api/student/my-items）で返す形。
 * 落とし物一覧（ItemListResponse）の項目に、2つ足したもの（フロントの mock/myPosts.js と同じ項目名）。
 *
 * @param hasApplication 受け取り申請があるか ← applications に、この投稿の行があるか
 *                       （G028: 申請があると削除できない）
 * @param postedAt       投稿日時            ← lost_item_posts.created_at（G027 に表示する）
 *
 * 12/14 作成。
 */
public record MyPostResponse(
        @JsonUnwrapped ItemListResponse item,
        boolean hasApplication,
        LocalDateTime postedAt) {

    public static MyPostResponse from(LostItemPost post, List<String> postImageUrls, boolean hasApplication) {
        return new MyPostResponse(ItemListResponse.from(post, postImageUrls), hasApplication, post.getCreatedAt());
    }
}
