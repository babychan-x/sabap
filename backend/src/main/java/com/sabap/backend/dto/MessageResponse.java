package com.sabap.backend.dto;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * D-1 メッセージ一覧・D-2 メッセージ詳細（/api/student/messages）で返す形。フロントの mock/messages.js と同じ項目名。
 *
 * @param messageId        メッセージID                ← messages.message_id
 * @param messageBox       'received'（受け取った）/ 'sent'（送った） ← 列ではない。ログイン中の学生が、どちらの側か
 * @param senderNickname   送った人のニックネーム      ← users.nickname（messages → handovers → applications.user_id でたどる）
 * @param senderIconNumber 送った人のアイコンの番号    ← users.icon_number
 * @param postId           対象の投稿ID                ← applications.post_id
 * @param messageBody      本文（1〜140文字）          ← messages.message
 * @param sentAt           送信日時                    ← messages.sent_at
 * @param isRead           読んだか                    ← messages.is_read
 *                         【仮】この列は管理者の「読んだか」（J-1）にも使うかもしれない。分けるかは要相談（api_table_map 確認事項 6）
 * @param post             対象の落とし物（一覧と同じ形）。投稿が消されていたら null
 *
 * 12/14 作成。
 */
public record MessageResponse(
        Integer messageId,
        String messageBox,
        String senderNickname,
        Integer senderIconNumber,
        Integer postId,
        String messageBody,
        LocalDateTime sentAt,
        @JsonProperty("isRead") boolean isRead,
        ItemListResponse post) {
}
