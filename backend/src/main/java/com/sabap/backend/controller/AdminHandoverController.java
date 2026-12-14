package com.sabap.backend.controller;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.AdminDtos;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.Handover;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.entity.User;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.HandoverRepository;
import com.sabap.backend.repository.UserRepository;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.PostImageService;
import com.sabap.backend.service.PostViewService;

/**
 * 管理者用の受け渡しの API（窓口）。フロント（frontend-admin）の api/handovers.js が、ここに頼みに来る。
 * どれも、ログインしていない・無効化された管理者は 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。K-1（一覧）・K-2（詳細）。K-3〜K-5（承認の取消・受け渡し完了・解除）は AdminActionController にある。
 *
 * 受け渡し（handovers）の行は、承認（I-3）のときに作る想定。申請が「承認済み」のものだけを受け渡しとして見せる
 * （承認を取り消した申請の行は、一覧に出さない。フロントの仮データと同じ）。
 *   before（受け渡し前）: handed_over_at が空 ／ done（受け渡し済み）: handed_over_at に値がある
 */
@RestController
@RequestMapping("/api/admin/handovers")
public class AdminHandoverController {

    public static final String STATUS_BEFORE = "before";
    public static final String STATUS_DONE = "done";

    private final AdminAuthService adminAuthService;
    private final HandoverRepository handoverRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final PostViewService postViewService;
    private final PostImageService postImageService;

    public AdminHandoverController(AdminAuthService adminAuthService, HandoverRepository handoverRepository,
            ApplicationRepository applicationRepository, UserRepository userRepository,
            PostViewService postViewService, PostImageService postImageService) {
        this.adminAuthService = adminAuthService;
        this.handoverRepository = handoverRepository;
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.postViewService = postViewService;
        this.postImageService = postImageService;
    }

    /**
     * K-1 受け渡し一覧（G053）: GET /api/admin/handovers?status=before|done
     * 【仮】並び順は設計書に無い。受け渡し前は受け取り期限の近い順、受け渡し済みは受け渡した日時の新しい順
     * status が before・done 以外 400: INVALID_INPUT
     */
    @GetMapping
    public ResponseEntity<?> list(@RequestParam(defaultValue = STATUS_BEFORE) String status,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        if (!STATUS_BEFORE.equals(status) && !STATUS_DONE.equals(status)) {
            return ErrorResponse.of(HttpStatus.BAD_REQUEST, "INVALID_INPUT", "status は before か done にしてください。");
        }
        boolean wantDone = STATUS_DONE.equals(status);

        List<Handover> all = handoverRepository.findAll();
        Map<Integer, Application> applications = all.isEmpty() ? Map.of()
                : applicationRepository.findAllById(all.stream().map(Handover::getApplicationId).distinct().toList())
                        .stream().collect(Collectors.toMap(Application::getApplicationId, Function.identity()));
        List<Handover> handovers = all.stream()
                .filter(h -> isApproved(applications.get(h.getApplicationId())))
                .filter(h -> (h.getHandedOverAt() != null) == wantDone)
                .sorted(wantDone
                        ? Comparator.comparing(Handover::getHandedOverAt, Comparator.reverseOrder())
                        : Comparator.comparing(Handover::getPickupEndAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        Map<Integer, ItemListResponse> items = postViewService.itemsById(handovers.stream()
                .map(h -> applications.get(h.getApplicationId()).getPostId()).distinct().toList());
        return ResponseEntity.ok(handovers.stream()
                .map(h -> new AdminDtos.HandoverListItem(
                        items.get(applications.get(h.getApplicationId()).getPostId()),
                        h.getHandoverId(), h.getPickupEndAt(), h.getHandedOverAt(), AdminDtos.ALWAYS_READ))
                .filter(row -> row.item() != null) // 投稿が消されていたら出さない
                .toList());
    }

    /**
     * K-2 受け渡しの詳細（G054）: GET /api/admin/handovers/{handoverId}
     * 成功 200: { status, item（落とし物）, applicant（受け取る学生と申請の内容）, handoverId, applicationId, pickupDeadline, handedOverAt }
     * 無い・申請が承認済みでない 404: NOT_FOUND
     */
    @GetMapping("/{handoverId}")
    public ResponseEntity<?> detail(@PathVariable Integer handoverId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<Handover> handover = handoverRepository.findById(handoverId);
        Optional<Application> application = handover.flatMap(h -> applicationRepository.findById(h.getApplicationId()))
                .filter(AdminHandoverController::isApproved);
        Optional<LostItemPost> post = application.flatMap(a -> postViewService.postsById(List.of(a.getPostId()))
                .values().stream().findFirst());
        if (post.isEmpty()) {
            return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "受け渡しが見つかりません。");
        }
        Handover h = handover.get();
        Application a = application.get();
        User user = userRepository.findById(a.getUserId()).orElse(null);

        return ResponseEntity.ok(new AdminDtos.HandoverDetail(
                h.getHandedOverAt() == null ? STATUS_BEFORE : STATUS_DONE,
                ItemListResponse.from(post.get(), postImageService.urlsOf(post.get().getPostId())),
                new AdminDtos.Applicant(
                        user == null ? "" : user.getNickname(),
                        user == null ? "" : user.getEmail(),
                        a.getLostDetail(),
                        a.getItemFeatures()),
                h.getHandoverId(),
                a.getApplicationId(),
                h.getPickupEndAt(),
                h.getHandedOverAt()));
    }

    private static boolean isApproved(Application application) {
        return application != null && "APPROVED".equals(application.getApplicationStatus());
    }
}
