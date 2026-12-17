package com.sabap.backend.service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.Handover;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.HandoverRepository;
import com.sabap.backend.repository.LostItemPostRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

/**
 * 毎日 0:00 の定時バッチの中身（要件定義書 第4.0版 4.1「受け取り申請管理機能」「落とし物情報自動更新・削除機能」「通知機能」）。
 * いつ動かすかは config/DailyBatchScheduler が決める（VPS だけで動く）。ここは「何をするか」だけ。
 *
 * 3つの仕事を、この順に行う（それぞれ別の @Transactional。1つが失敗しても、ほかは進める）:
 *   1. deleteOldPosts       投稿から2年たった投稿を、申請・受け渡し・メッセージ・通知ごと削除する
 *   2. disposeOldPosts      投稿から1年たった投稿（受け渡し済みを除く）を「処分済み」にする。
 *                           その落とし物の「承認待ち」と、受け渡し前の「承認済み」の申請は「期限切れ」にして、受け取り期限を無くす
 *   3. expireApprovals      受け取り期限を過ぎても受け渡していない「承認済み」の申請を「期限切れ」にする
 * 2 を 3 より先にするのは、同じ日に両方に当たる申請に、通知が2回届かないようにするため
 * （処分済みの通知に「申請は期限切れになりました。」を含めて、1回だけ通知する。要件定義書 通知機能）。
 *
 * now（いまの日時）を引数でもらうのは、テストで好きな日時を渡せるようにするため。
 *
 * 12/17: 管理者の操作と同時に動いても壊れないように、2 と 3 は、1件ずつ落とし物（投稿）に鍵をかけてから、
 *   最新の状態を読み直して確かめる（AdminApplicationActionService と同じ鍵。例: 0:00 ちょうどに受け渡しが完了したら、期限切れにしない）。
 *
 * 12/14 作成。
 */
@Service
public class DailyBatchService {

    private static final Set<String> NOT_YET_RETURNED = Set.of("NOT_ARRIVED", "ARRIVED");
    private static final String EXPIRED = "EXPIRED";
    private static final String DISPOSED_EXTRA = "申請は期限切れになりました。";

    private final LostItemPostRepository lostItemPostRepository;
    private final ApplicationRepository applicationRepository;
    private final HandoverRepository handoverRepository;
    private final NotificationService notificationService;
    private final StudentPostService studentPostService;

    /** 読み込んだ行を、いったん忘れる（clear）ために使う。忘れたあとに読むと、DB の最新の状態になる（12/17） */
    @PersistenceContext
    private EntityManager entityManager;

    public DailyBatchService(LostItemPostRepository lostItemPostRepository, ApplicationRepository applicationRepository,
            HandoverRepository handoverRepository, NotificationService notificationService,
            StudentPostService studentPostService) {
        this.lostItemPostRepository = lostItemPostRepository;
        this.applicationRepository = applicationRepository;
        this.handoverRepository = handoverRepository;
        this.notificationService = notificationService;
        this.studentPostService = studentPostService;
    }

    /**
     * 1. 投稿から2年たった投稿を削除する（状態に関係なく）。
     * 申請・受け渡し・メッセージ・通知は、DB の ON DELETE CASCADE で一緒に消える。
     * 写真のファイル（投稿の写真・申請の写真）も、DB の削除が確定してから消す（12/17。StudentPostService.deletePosts）。
     * 戻り値: 削除した投稿の数
     */
    @Transactional
    public int deleteOldPosts(LocalDateTime now) {
        // 候補を DB で絞ってから（2年より前に投稿されたもの）、23:59 の決まりで最後の確認をする
        List<LostItemPost> targets = lostItemPostRepository.findByCreatedAtBefore(
                now.minusYears(RetentionRules.DATA_RETENTION_YEARS)).stream()
                .filter(p -> RetentionRules.dataDeletionDeadline(p.getCreatedAt()).isBefore(now))
                .toList();
        studentPostService.deletePosts(targets);
        return targets.size();
    }

    /**
     * 2. 投稿から1年たった投稿（受け渡し済み・処分済みを除く）を「処分済み」にする。
     * 「承認待ち」と受け渡し前の「承認済み」の申請は「期限切れ」にして、受け取り期限を無くす（受け渡しの行を消す）。
     * 却下済み・期限切れの申請は変えない。
     * 通知: その落とし物に申請した学生に「処分済み」を1人1件。期限切れにした申請の学生には「申請は期限切れになりました。」を足す。
     * 戻り値: 処分済みにした投稿の数
     */
    @Transactional
    public int disposeOldPosts(LocalDateTime now) {
        List<Integer> targetIds = lostItemPostRepository.findByCreatedAtBefore(
                now.minusYears(RetentionRules.STORAGE_YEARS)).stream()
                .filter(p -> NOT_YET_RETURNED.contains(p.getItemStatus()))
                .filter(p -> RetentionRules.storageDeadline(p.getCreatedAt()).isBefore(now))
                .map(LostItemPost::getPostId)
                .toList();
        entityManager.clear(); // 候補の番号だけ残して、読んだ中身は忘れる（下で、鍵をかけて読み直す）

        int count = 0;
        for (Integer postId : targetIds) {
            // 鍵をかけて読み直す。待っている間に受け渡し済みになっていたら、処分しない
            LostItemPost post = lostItemPostRepository.findByIdForUpdate(postId).orElse(null);
            if (post == null || !NOT_YET_RETURNED.contains(post.getItemStatus())) {
                continue;
            }
            count++;
            post.setItemStatus("DISPOSED");
            lostItemPostRepository.save(post);

            // 同じ学生が何回か申請していても（期限切れのあと再申請など）、通知は1人1件。新しい申請に付ける
            Map<Integer, Application> latestByUser = new LinkedHashMap<>();
            Map<Integer, Boolean> expiredByUser = new LinkedHashMap<>();
            // 新しい順に並んでくるので、学生ごとに最初に出てきたものが、いちばん新しい申請
            for (Application a : applicationRepository.findByPostIdOrderByCreatedAtDesc(post.getPostId())) {
                latestByUser.putIfAbsent(a.getUserId(), a);
                if (expireIfActive(a, now)) {
                    expiredByUser.put(a.getUserId(), true);
                }
            }
            latestByUser.forEach((userId, a) -> notificationService.notifyApplicant(a, post,
                    NotificationService.DISPOSED, expiredByUser.containsKey(userId) ? DISPOSED_EXTRA : ""));
        }
        return count;
    }

    /** 承認待ち・受け渡し前の承認済みなら期限切れにして、受け取り期限（受け渡しの行）を消す。変えたら true */
    private boolean expireIfActive(Application a, LocalDateTime now) {
        String status = a.getApplicationStatus();
        if (!"PENDING".equals(status) && !"APPROVED".equals(status)) {
            return false; // 却下済み・期限切れは変えない
        }
        Handover handover = handoverRepository.findByApplicationId(a.getApplicationId()).orElse(null);
        if (handover != null && handover.getHandedOverAt() != null) {
            return false; // 受け渡し済み（ふつうは投稿も受け渡し済みなので、ここには来ない）
        }
        if (handover != null) {
            handoverRepository.delete(handover);
        }
        markExpired(a, now);
        return true;
    }

    /**
     * 3. 受け取り期限を過ぎても受け渡していない「承認済み」の申請を「期限切れ」にして、学生に通知する。
     * 【仮】受け取り期限（受け渡しの行）は消さずに残す（学生の画面で、いつが期限だったか見えるように）。
     *       要件定義書の「受け取り期限を無効にする」は、処分済みのとき（上の 2）にだけ書いてある。
     * 戻り値: 期限切れにした申請の数
     */
    @Transactional
    public int expireApprovals(LocalDateTime now) {
        List<Integer> handoverIds = handoverRepository.findByHandedOverAtIsNullAndPickupEndAtBefore(now).stream()
                .map(Handover::getHandoverId)
                .toList();
        entityManager.clear(); // 候補の番号だけ残して、読んだ中身は忘れる（下で、鍵をかけて読み直す）

        int count = 0;
        for (Integer handoverId : handoverIds) {
            Integer postId = handoverRepository.findApplicationIdById(handoverId)
                    .flatMap(applicationRepository::findPostIdById)
                    .orElse(null);
            LostItemPost post = postId == null ? null : lostItemPostRepository.findByIdForUpdate(postId).orElse(null);
            if (post == null) {
                continue;
            }
            // 鍵をかけたあとで読み直す。待っている間に、受け渡し完了・承認の取消があったら、期限切れにしない
            Handover handover = handoverRepository.findById(handoverId).orElse(null);
            if (handover == null || handover.getHandedOverAt() != null || !handover.getPickupEndAt().isBefore(now)) {
                continue;
            }
            Application a = applicationRepository.findById(handover.getApplicationId()).orElse(null);
            if (a == null || !"APPROVED".equals(a.getApplicationStatus())) {
                continue;
            }
            markExpired(a, now);
            notificationService.notifyApplicant(a, post, NotificationService.APPROVAL_EXPIRED);
            count++;
        }
        return count;
    }

    /** 申請を期限切れにする。学生がまだ見ていない結果になるので is_result_read を false に戻す */
    private void markExpired(Application a, LocalDateTime now) {
        a.setApplicationStatus(EXPIRED);
        a.setReviewedAt(now); // 【仮】期限切れになった日時を、結果が決まった日時として入れる
        a.setResultRead(false);
        applicationRepository.save(a);
    }
}
