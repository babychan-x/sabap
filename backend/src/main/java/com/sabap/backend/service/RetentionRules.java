package com.sabap.backend.service;

import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * 期限の決まり（要件定義書 第4.0版 4.1・UC-22・UC-3-2。12/14 チームで「列は作らず計算する」と決定）。
 * 画面に出す保管期限と、毎日 0:00 の定時バッチ処理（あとで作る）が、同じ決まりを使うように、ここにまとめた。
 *
 *   保管期限（処分期限）: 投稿から1年。過ぎたら「処分済み」にする
 *   データの保存期間    : 投稿から2年。過ぎたら投稿を、申請・受け渡し・メッセージごと削除する
 *   受け取り期限        : 承認した日時の7日後。過ぎても受け渡していなければ「期限切れ」にする
 *
 * 12/14 作成。
 */
public final class RetentionRules {

    /** 保管期限（投稿から何年） */
    public static final int STORAGE_YEARS = 1;
    /** データの保存期間（投稿から何年） */
    public static final int DATA_RETENTION_YEARS = 2;
    /** 受け取り期限（承認から何日） */
    public static final int PICKUP_DAYS = 7;

    private RetentionRules() {
    }

    /**
     * 画面に出す保管期限: 投稿日の1年後の日の 23:59（例: 2026/10/13 16:00 に投稿 → 2027/10/13 23:59）。
     * 【仮】要件定義書は「投稿から1年」とだけ書いている。バッチは毎日 0:00 に動くので、
     *       その直前の 23:59 を期限として見せる（表示と、実際に処分済みになる時刻をそろえるため）。
     * 投稿日時が無ければ null。
     */
    public static LocalDateTime storageDeadline(LocalDateTime postedAt) {
        if (postedAt == null) {
            return null;
        }
        return postedAt.toLocalDate().plusYears(STORAGE_YEARS).atTime(LocalTime.of(23, 59));
    }

    /**
     * データの削除期限: 投稿日の2年後の日の 23:59。これを過ぎたら、定時バッチで投稿ごと削除する。
     * 【仮】保管期限と同じ数え方にそろえた。12/14 追加。
     */
    public static LocalDateTime dataDeletionDeadline(LocalDateTime postedAt) {
        return postedAt.toLocalDate().plusYears(DATA_RETENTION_YEARS).atTime(LocalTime.of(23, 59));
    }

    /**
     * 受け取り期限: 承認した日の7日後の日の 23:59（例: 2026/12/14 10:00 に承認 → 2026/12/21 23:59）。
     * 【仮】要件定義書は「承認から7日」とだけ書いている。保管期限と同じく、バッチ（毎日 0:00）の直前の 23:59 にそろえた。
     * 12/14 追加（I-3 承認で使う）。
     */
    public static LocalDateTime pickupDeadline(LocalDateTime approvedAt) {
        return approvedAt.toLocalDate().plusDays(PICKUP_DAYS).atTime(LocalTime.of(23, 59));
    }
}
