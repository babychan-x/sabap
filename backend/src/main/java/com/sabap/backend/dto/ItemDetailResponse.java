package com.sabap.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonUnwrapped;

/**
 * B-2 落とし物詳細（GET /api/student/items/{id}）で返す形。
 * 一覧（ItemListResponse）の項目に、myApplicationStatus を1つ足したもの。
 *
 * @JsonUnwrapped: item の中身を、入れ子にせずに同じ高さに並べる。
 *   { "postId": 1, "itemName": "…", …, "myApplicationStatus": "PENDING" } の形になる（フロントの仮データと同じ）。
 *
 * @param myApplicationStatus ログイン中の学生の、この投稿への申請の状況（いちばん新しい申請）。
 *                            PENDING / APPROVED / REJECTED / EXPIRED。申請していない・ログインしていないときは null
 *                            ← applications.application_status
 * @param isMyPost            ログイン中の学生が、この落とし物を投稿した本人か（12/18 追加）。
 *                            本人なら G017 で「受け取り申請する」を出さない ← lost_item_posts.user_id と比べる
 *
 * 12/14 作成。
 */
public record ItemDetailResponse(
        @JsonUnwrapped ItemListResponse item,
        String myApplicationStatus,
        @JsonProperty("isMyPost") boolean isMyPost) {
}
