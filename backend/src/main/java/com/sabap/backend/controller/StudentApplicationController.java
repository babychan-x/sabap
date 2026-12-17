package com.sabap.backend.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.ApplicationResponse;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.Handover;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.ApplicationImageRepository;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.HandoverRepository;
import com.sabap.backend.service.ImageUrls;
import com.sabap.backend.service.PostViewService;

/**
 * 学生の「自分の受け取り申請」の API（窓口）。フロントの api/applications.js が、ここに頼みに来る。
 * どれも、ログインしていないと 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。E-1（一覧）・E-2（詳細）・結果を見たことにする。E-3（申請する）は写真の保存ができてから。
 */
@RestController
@RequestMapping("/api/student/applications")
public class StudentApplicationController {

    /** 同じ投稿に、これがあると「もう一度申請」できない申請状況（G015。要件定義書 第4.0版 4.1） */
    private static final Set<String> BLOCKING_STATUSES = Set.of("PENDING", "APPROVED", "REJECTED");

    private final ApplicationRepository applicationRepository;
    private final ApplicationImageRepository applicationImageRepository;
    private final HandoverRepository handoverRepository;
    private final PostViewService postViewService;

    public StudentApplicationController(ApplicationRepository applicationRepository,
            ApplicationImageRepository applicationImageRepository, HandoverRepository handoverRepository,
            PostViewService postViewService) {
        this.applicationRepository = applicationRepository;
        this.applicationImageRepository = applicationImageRepository;
        this.handoverRepository = handoverRepository;
        this.postViewService = postViewService;
    }

    /**
     * E-1 受け取り申請一覧（G033）: GET /api/student/applications
     * 成功 200: 自分の申請の配列（申請日時の新しい順）。申請した落とし物（post）を付ける
     */
    @GetMapping
    public ResponseEntity<?> list(
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        List<Application> myApplications = applicationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return ResponseEntity.ok(toResponses(myApplications, myApplications, false, userId));
    }

    /**
     * E-2 申請の詳細（G014・G015・G034）: GET /api/student/applications/{applicationId}
     * 成功 200: 一覧と同じ項目 ＋ applicationImageUrls（申請の写真）
     * 無い・自分の申請ではない 404: NOT_FOUND
     */
    @GetMapping("/{applicationId}")
    public ResponseEntity<?> detail(@PathVariable Integer applicationId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<Application> found = applicationRepository.findById(applicationId)
                .filter(a -> userId.equals(a.getUserId()));
        if (found.isEmpty()) {
            return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "申請が見つかりません。");
        }
        // 「もう一度申請できるか」を計算するために、自分のほかの申請も取る
        List<Application> myApplications = applicationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return ResponseEntity.ok(toResponses(List.of(found.get()), myApplications, true, userId).get(0));
    }

    /**
     * 申請の結果（承認・却下）を見たことにする（G033 で申請を開いたとき。NEW マークを消す）:
     * PATCH /api/student/applications/{applicationId}/read
     * 【仮】設計書には無い API（フロントの api/applications.js の markApplicationRead に合わせた）
     * 成功 204。無い・自分の申請ではない 404: NOT_FOUND
     * ※ 管理者が結果を変えたとき（承認・却下・承認の取消など）は、その API で is_result_read を false に戻す（管理者用 API を作るとき）
     */
    @PatchMapping("/{applicationId}/read")
    public ResponseEntity<?> markResultRead(@PathVariable Integer applicationId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<Application> found = applicationRepository.findById(applicationId)
                .filter(a -> userId.equals(a.getUserId()));
        if (found.isEmpty()) {
            return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "申請が見つかりません。");
        }
        Application application = found.get();
        if (!application.isResultRead()) {
            application.setResultRead(true);
            applicationRepository.save(application);
        }
        return ResponseEntity.noContent().build();
    }

    /**
     * 申請を、画面に返す形にする。受け渡しと落とし物は、まとめて1回ずつ DB から取る。
     * @param applications   返す申請
     * @param myApplications 自分の申請全部（canReapply の計算に使う）
     * @param withImages     申請の写真を付けるか（詳細だけ）
     * @param userId         見ている学生（投稿者本人でなければ、発見場所の詳細は返さない。12/17）
     */
    private List<ApplicationResponse> toResponses(List<Application> applications, List<Application> myApplications,
            boolean withImages, Integer userId) {
        List<Integer> applicationIds = applications.stream().map(Application::getApplicationId).toList();
        Map<Integer, Handover> handovers = applicationIds.isEmpty() ? Map.of()
                : handoverRepository.findByApplicationIdIn(applicationIds).stream()
                        .collect(Collectors.toMap(Handover::getApplicationId, Function.identity(), (a, b) -> a));
        Map<Integer, LostItemPost> postEntities = postViewService.postsById(
                applications.stream().map(Application::getPostId).distinct().toList());
        Map<Integer, ItemListResponse> posts = postViewService.toItemsForStudent(postEntities.values(), userId);

        return applications.stream().map(a -> {
            Handover handover = handovers.get(a.getApplicationId());
            ItemListResponse post = posts.get(a.getPostId());
            LostItemPost postEntity = postEntities.get(a.getPostId());
            boolean approved = "APPROVED".equals(a.getApplicationStatus());
            List<String> images = withImages
                    ? applicationImageRepository.findByApplicationIdOrderByImageNumberAsc(a.getApplicationId()).stream()
                            .map(image -> ImageUrls.application(image.getApplicationImageId())) // URL は ImageUrls の決まり（12/17）
                            .toList()
                    : null;
            return new ApplicationResponse(
                    a.getApplicationId(),
                    a.getPostId(),
                    a.getApplicationStatus(),
                    handover != null && handover.getHandedOverAt() != null,
                    a.isResultRead(), // applications.is_result_read（12/14 追加の列）
                    postEntity != null && postEntity.isMessageSent(),
                    a.getCreatedAt(),
                    a.getLostDetail(),
                    a.getItemFeatures(),
                    handover == null ? null : handover.getPickupEndAt(),
                    approved ? "学生厚生課" : "", // 受け取り場所は「学生厚生課」で固定（12/14 チームで決定。要件定義書 4.1）。列は作らない
                    canReapply(a, post, myApplications),
                    post,
                    images);
        }).toList();
    }

    /**
     * もう一度申請できるか（G015）。期限切れの申請で、受け取り申請の禁止条件に1つも当たらないときだけ true。
     * 禁止条件（要件定義書 第4.0版 4.1）: 受け渡し済み・処分済み／非表示にされた投稿／
     *   同じ投稿に、自分の「承認待ち」「承認済み」「却下済み」の申請がほかにある
     * フロントの仮データ（api/applications.js の canReapplyMock）と同じ条件。
     */
    private static boolean canReapply(Application application, ItemListResponse post, List<Application> myApplications) {
        if (!"EXPIRED".equals(application.getApplicationStatus()) || post == null || post.isHidden()) {
            return false;
        }
        if ("RETURNED".equals(post.itemStatus()) || "DISPOSED".equals(post.itemStatus())) {
            return false;
        }
        return myApplications.stream().noneMatch(other -> other.getPostId().equals(application.getPostId())
                && !other.getApplicationId().equals(application.getApplicationId())
                && BLOCKING_STATUSES.contains(other.getApplicationStatus()));
    }
}
