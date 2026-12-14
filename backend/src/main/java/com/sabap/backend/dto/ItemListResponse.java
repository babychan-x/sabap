package com.sabap.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.service.RetentionRules;

/**
 * B-1 落とし物一覧（GET /api/student/items）で、画面に返す1件分の形（DTO = 画面に返すための入れ物）。
 *
 * 項目名は、フロントの仮データ（frontend-student/src/mock/items.js）と同じにした。
 * こうすると、フロントの画面のコードを変えずに、本物の API に切り替えられる。
 * entity（LostItemPost）をそのまま返さないのは、項目名がずれるため
 * （例: entity の isPublic() は JSON では "public" という名前になってしまう。フロントは isHidden を待っている）。
 *
 * 12/13 作成（仮）。項目はバックエンド担当と相談して変えてよい。
 *
 * @param postId          投稿ID                ← lost_item_posts.post_id
 * @param itemName        落とし物名            ← lost_item_posts.item_name
 * @param itemCategory    カテゴリー            ← lost_item_posts.category
 * @param foundAt         拾得日時              ← lost_item_posts.found_at（JSON では "2026-10-13T16:00:00" の形になる）
 * @param building        発見場所の号館        ← lost_item_posts.building
 * @param floor           発見場所の階数        ← lost_item_posts.floor
 * @param locationDetail  発見場所の詳細        ← lost_item_posts.location_detail（未入力は空文字にする）
 * @param itemStatus      保管場所ステータス    ← lost_item_posts.item_status（NOT_ARRIVED など）
 * @param itemDescription 特徴                  ← lost_item_posts.description（未入力は空文字にする）
 * @param isHidden        非表示にされた投稿か  ← lost_item_posts.is_public の逆
 * @param storageDeadline 保管期限              ← 列は無い。投稿日時（created_at）から計算する（RetentionRules。12/14 決定）
 * @param postImageUrls   写真のパスの一覧      ← post_images.image_path（image_number の順）
 */
public record ItemListResponse(
        Integer postId,
        String itemName,
        String itemCategory,
        LocalDateTime foundAt,
        String building,
        String floor,
        String locationDetail,
        String itemStatus,
        String itemDescription,
        // boolean の名前が is で始まると、JSON の名前から is が消えることがあるので、名前を書いて固定する
        @JsonProperty("isHidden") boolean isHidden,
        LocalDateTime storageDeadline,
        List<String> postImageUrls) {

    /** 投稿（entity）と写真のパスから、画面に返す形を作る */
    public static ItemListResponse from(LostItemPost post, List<String> postImageUrls) {
        return new ItemListResponse(
                post.getPostId(),
                post.getItemName(),
                post.getCategory(),
                post.getFoundAt(),
                post.getBuilding(),
                post.getFloor(),
                post.getLocationDetail() == null ? "" : post.getLocationDetail(),
                post.getItemStatus(),
                post.getDescription() == null ? "" : post.getDescription(),
                !post.isPublic(),
                RetentionRules.storageDeadline(post.getCreatedAt()), // 保管期限: 投稿から1年（列は作らず計算。12/14 決定）
                postImageUrls);
    }
}
