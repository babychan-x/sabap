package com.sabap.backend.config;

import java.time.LocalDateTime;
import java.time.ZoneId;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.sabap.backend.service.DailyBatchService;

/**
 * 毎日 0:00（日本時間）に、定時バッチ（DailyBatchService）を動かす係。
 *
 * application.properties の app.batch.enabled が true のときだけ、この係が作られる（＝バッチが動く）。
 *   ふだん（各自のパソコン）: false（何もしない）
 *   VPS のサーバー          : 環境変数 BATCH_ENABLED=true にして動かす
 * みんなのパソコンの backend が同じ DB につながっているので、全員で動かすと通知が何回も入ってしまうため。
 *
 * 12/14 作成。
 */
@Component
@EnableScheduling
@ConditionalOnProperty(name = "app.batch.enabled", havingValue = "true")
public class DailyBatchScheduler {

    private static final Logger log = LoggerFactory.getLogger(DailyBatchScheduler.class);
    private static final String ZONE = "Asia/Tokyo";

    private final DailyBatchService dailyBatchService;

    public DailyBatchScheduler(DailyBatchService dailyBatchService) {
        this.dailyBatchService = dailyBatchService;
        log.info("定時バッチが有効です（毎日 0:00 {}）", ZONE);
    }

    /** cron の書き方: 秒 分 時 日 月 曜日 → 毎日 0時0分0秒 */
    @Scheduled(cron = "0 0 0 * * *", zone = ZONE)
    public void runDaily() {
        LocalDateTime now = LocalDateTime.now(ZoneId.of(ZONE));
        log.info("定時バッチを始めます（{}）", now);
        // 1つが失敗しても、残りは動かす（失敗はログに残す）
        run("2年たった投稿の削除", () -> dailyBatchService.deleteOldPosts(now));
        run("1年たった投稿を処分済みに", () -> dailyBatchService.disposeOldPosts(now));
        run("受け取り期限切れ", () -> dailyBatchService.expireApprovals(now));
        log.info("定時バッチが終わりました");
    }

    private void run(String name, java.util.function.IntSupplier job) {
        try {
            log.info("  {}: {} 件", name, job.getAsInt());
        } catch (RuntimeException e) {
            log.error("  {}: 失敗しました", name, e);
        }
    }
}
