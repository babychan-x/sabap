package com.sabap.backend.service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.Handover;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.HandoverRepository;
import com.sabap.backend.repository.LostItemPostRepository;

/**
 * 管理者が、申請と受け渡しを変える係（I-3・I-4・K-3・K-4・K-5）。
 * どれも @Transactional: 途中で ApiException が出たら、DB への書き込みを全部取り消す。
 *
 * 結果が変わった申請は、is_result_read（学生が結果を見たか）を false に戻す（学生の画面で「新しい結果」になる）。
 * 学生には notifications で知らせる（NotificationService）。
 *
 * 12/17: 管理者が同時に操作しても壊れないように、どの処理も最初に、対象の落とし物（投稿）の行に鍵をかける
 *   （lockPostOfApplication・lockPostOfHandover）。同じ落とし物への操作は1つずつ順番になり、
 *   あとの人は、前の人の結果を見てから確かめ直す。もう状態が変わっていたら 409（画面は「すでに処理されています」など）。
 *   例: 2人が同じ落とし物の別々の申請を同時に承認 → 1人目だけ成功、2人目は 409 APPROVAL_NOT_ALLOWED
 *
 * 12/14 作成。
 */
@Service
public class AdminApplicationActionService {

    public static final String PENDING = "PENDING";
    public static final String APPROVED = "APPROVED";
    public static final String REJECTED = "REJECTED";

    /** K-3 承認の取消の理由: 間違えて承認した → 承認待ちに戻す */
    public static final String REASON_MISTAKE = "mistake";
    /** K-3 承認の取消の理由: 本人確認ができなかった → 却下にする */
    public static final String REASON_IDENTITY = "identity";

    private final ApplicationRepository applicationRepository;
    private final HandoverRepository handoverRepository;
    private final LostItemPostRepository lostItemPostRepository;
    private final NotificationService notificationService;

    public AdminApplicationActionService(ApplicationRepository applicationRepository,
            HandoverRepository handoverRepository, LostItemPostRepository lostItemPostRepository,
            NotificationService notificationService) {
        this.applicationRepository = applicationRepository;
        this.handoverRepository = handoverRepository;
        this.lostItemPostRepository = lostItemPostRepository;
        this.notificationService = notificationService;
    }

    /**
     * I-3 承認（D003）。
     * 承認できるのは: 申請が承認待ち ／ 同じ投稿に、ほかの承認済みの申請が無い ／ 落とし物が受け渡し済み・処分済みでない
     * 承認すると: 申請を承認済みに、受け渡し（handovers）を1行作って受け取り期限（承認の7日後）を入れる、学生に通知。
     * 同じ投稿のほかの承認待ちの申請は、承認待ちのまま（設計書どおり）。
     */
    @Transactional
    public void approve(Integer adminId, Integer applicationId) {
        lockPostOfApplication(applicationId);
        Application application = findApplication(applicationId);
        requireStatus(application, PENDING, "APPLICATION_NOT_PENDING", "承認待ちの申請ではありません。");
        LostItemPost post = findPost(application.getPostId());

        boolean otherApproved = applicationRepository.findByPostIdOrderByCreatedAtDesc(post.getPostId()).stream()
                .anyMatch(a -> APPROVED.equals(a.getApplicationStatus()));
        boolean unavailable = Set.of("RETURNED", "DISPOSED").contains(post.getItemStatus());
        if (otherApproved || unavailable) {
            throw new ApiException(HttpStatus.CONFLICT, "APPROVAL_NOT_ALLOWED",
                    "ほかの申請が承認済みか、落とし物が受け渡し済み・処分済みのため、承認できません。");
        }

        LocalDateTime now = LocalDateTime.now();
        setResult(application, APPROVED, adminId, now);

        // 受け渡しの行は申請ごとに1つだけ（handovers.application_id は UNIQUE）。古い行が残っていたら使い回す
        Handover handover = handoverRepository.findByApplicationId(applicationId).orElseGet(Handover::new);
        handover.setApplicationId(applicationId);
        handover.setAdminId(adminId);
        handover.setHandedOverAt(null);
        handover.setPickupStartAt(now);
        handover.setPickupEndAt(RetentionRules.pickupDeadline(now));
        handoverRepository.save(handover);

        notificationService.notifyApplicant(application, post, NotificationService.APPLY_APPROVED);
    }

    /** I-4 却下（D005）。承認待ちの申請だけ。却下済みにして、学生に通知 */
    @Transactional
    public void reject(Integer adminId, Integer applicationId) {
        lockPostOfApplication(applicationId);
        Application application = findApplication(applicationId);
        requireStatus(application, PENDING, "APPLICATION_NOT_PENDING", "承認待ちの申請ではありません。");
        LostItemPost post = findPost(application.getPostId());

        setResult(application, REJECTED, adminId, LocalDateTime.now());
        notificationService.notifyApplicant(application, post, NotificationService.APPLY_REJECTED);
    }

    /**
     * K-3 承認の取消（D009）。承認済みで、まだ受け渡していない申請だけ。
     * reason = mistake（間違えて承認）→ 承認待ちに戻す、学生に「承認が取り消されました」
     * reason = identity（本人確認できない）→ 却下にする、学生に「却下されました」
     * 受け取り期限を無くすため、受け渡しの行を消す。
     * 戻り値: 取消のあとの申請状況（PENDING か REJECTED）
     */
    @Transactional
    public String cancelApproval(Integer adminId, Integer applicationId, String reason) {
        if (!REASON_MISTAKE.equals(reason) && !REASON_IDENTITY.equals(reason)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CANCEL_REASON_REQUIRED",
                    "取消の理由（mistake か identity）を選んでください。");
        }
        lockPostOfApplication(applicationId);
        Application application = findApplication(applicationId);
        requireStatus(application, APPROVED, "INVALID_HANDOVER_STATE", "承認済みの申請ではありません。");
        Handover handover = handoverRepository.findByApplicationId(applicationId).orElse(null);
        if (handover != null && handover.getHandedOverAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_HANDOVER_STATE",
                    "受け渡し済みのため、承認を取り消せません。先に受け渡しを解除してください。");
        }
        LostItemPost post = findPost(application.getPostId());

        if (handover != null) {
            handoverRepository.delete(handover);
        }
        if (REASON_MISTAKE.equals(reason)) {
            setResult(application, PENDING, adminId, null); // 承認待ちに戻すので、確認した日時は空に戻す
            notificationService.notifyApplicant(application, post, NotificationService.APPROVAL_CANCELLED);
            return PENDING;
        }
        setResult(application, REJECTED, adminId, LocalDateTime.now());
        notificationService.notifyApplicant(application, post, NotificationService.APPLY_REJECTED);
        return REJECTED;
    }

    /**
     * K-4 受け渡し完了（D011）。承認済みで、まだ受け渡していない受け渡しだけ。
     * 受け渡した日時を入れる、落とし物を「受け渡し済み」に、同じ投稿のほかの承認待ちの申請を自動で却下して通知する。
     * 受け取った学生には「受け渡しが完了しました」を通知する（【仮】設計書に書いていない。学生の通知画面にはある種類）。
     */
    @Transactional
    public void completeHandover(Integer adminId, Integer handoverId) {
        lockPostOfHandover(handoverId);
        Handover handover = handoverRepository.findById(handoverId).orElseThrow(() -> ApiException.notFound("受け渡し"));
        Application application = findApplication(handover.getApplicationId());
        if (!APPROVED.equals(application.getApplicationStatus()) || handover.getHandedOverAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_HANDOVER_STATE", "受け渡し前の受け渡しではありません。");
        }
        LostItemPost post = findPost(application.getPostId());
        LocalDateTime now = LocalDateTime.now();

        handover.setHandedOverAt(now);
        handover.setAdminId(adminId); // 【仮】受け渡しを担当した管理者で上書きする
        handoverRepository.save(handover);
        post.setItemStatus("RETURNED");
        lostItemPostRepository.save(post);
        notificationService.notifyApplicant(application, post, NotificationService.HANDOVER_COMPLETED);

        List<Application> others = applicationRepository.findByPostIdOrderByCreatedAtDesc(post.getPostId()).stream()
                .filter(a -> PENDING.equals(a.getApplicationStatus()))
                .toList();
        for (Application other : others) {
            setResult(other, REJECTED, adminId, now);
            notificationService.notifyApplicant(other, post, NotificationService.APPLY_REJECTED);
        }
    }

    /**
     * K-5 受け渡しの解除（D013）。受け渡し済みの受け渡しだけ。
     * 受け渡した日時を空に戻して受け渡し前の一覧へ、落とし物は「学生厚生課到着済み」に戻す（12/14 決定）。
     * 自動で却下したほかの申請は戻さない（設計書どおり）。
     * 通知: その落とし物に申請した学生全員に「受け渡しが解除されました」を1人1件
     *       （要件定義書 通知機能「対象: 当該落とし物の受け取り申請者」。12/14 ユーザー決定）。
     */
    @Transactional
    public void releaseHandover(Integer adminId, Integer handoverId) {
        lockPostOfHandover(handoverId);
        Handover handover = handoverRepository.findById(handoverId).orElseThrow(() -> ApiException.notFound("受け渡し"));
        Application application = findApplication(handover.getApplicationId());
        if (!APPROVED.equals(application.getApplicationStatus()) || handover.getHandedOverAt() == null) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_HANDOVER_STATE", "受け渡し済みの受け渡しではありません。");
        }
        LostItemPost post = findPost(application.getPostId());

        handover.setHandedOverAt(null);
        handoverRepository.save(handover);
        post.setItemStatus("ARRIVED");
        lostItemPostRepository.save(post);

        // 同じ学生が何回か申請していても、通知は1人1件（新しい順に並んでくるので、最初に出てきた申請に付ける）
        Map<Integer, Application> latestByUser = new LinkedHashMap<>();
        for (Application a : applicationRepository.findByPostIdOrderByCreatedAtDesc(post.getPostId())) {
            latestByUser.putIfAbsent(a.getUserId(), a);
        }
        latestByUser.put(application.getUserId(), application); // 受け取った学生は、承認済みの申請に付ける
        latestByUser.values().forEach(a ->
                notificationService.notifyApplicant(a, post, NotificationService.HANDOVER_CANCELLED));
    }

    // ---- ここから下は、上の処理で共通に使う小さな部品 ----

    /**
     * 申請の落とし物（投稿）に鍵をかける（12/17）。処理のいちばん最初に呼ぶ。
     * 申請そのものは、鍵をかけたあとで読む（待っている間に、ほかの人が変えた結果を読むため）
     */
    private void lockPostOfApplication(Integer applicationId) {
        Integer postId = applicationRepository.findPostIdById(applicationId)
                .orElseThrow(() -> ApiException.notFound("申請"));
        lostItemPostRepository.findByIdForUpdate(postId).orElseThrow(() -> ApiException.notFound("落とし物"));
    }

    /** 受け渡しの落とし物（投稿）に鍵をかける（12/17）。処理のいちばん最初に呼ぶ */
    private void lockPostOfHandover(Integer handoverId) {
        Integer applicationId = handoverRepository.findApplicationIdById(handoverId)
                .orElseThrow(() -> ApiException.notFound("受け渡し"));
        lockPostOfApplication(applicationId);
    }

    private Application findApplication(Integer applicationId) {
        return applicationRepository.findById(applicationId).orElseThrow(() -> ApiException.notFound("申請"));
    }

    private LostItemPost findPost(Integer postId) {
        return lostItemPostRepository.findById(postId).orElseThrow(() -> ApiException.notFound("落とし物"));
    }

    private static void requireStatus(Application application, String expected, String code, String message) {
        if (!expected.equals(application.getApplicationStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, code, message);
        }
    }

    /** 申請の結果を変える。学生がまだ見ていない結果になるので is_result_read を false に戻す */
    private void setResult(Application application, String status, Integer adminId, LocalDateTime reviewedAt) {
        application.setApplicationStatus(status);
        application.setAdminId(adminId);
        application.setReviewedAt(reviewedAt);
        application.setResultRead(false);
        applicationRepository.save(application);
    }
}
