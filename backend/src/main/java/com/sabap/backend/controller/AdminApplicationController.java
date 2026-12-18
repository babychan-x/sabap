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
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.AdminDtos;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.ApplicationImage;
import com.sabap.backend.entity.Handover;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.entity.User;
import com.sabap.backend.repository.ApplicationImageRepository;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.HandoverRepository;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.repository.UserRepository;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.ImageUrls;
import com.sabap.backend.service.PostImageService;
import com.sabap.backend.service.PostViewService;

/**
 * 管理者用の受け取り申請の API（窓口）。フロント（frontend-admin）の api/applications.js が、ここに頼みに来る。
 * どれも、ログインしていない・無効化された管理者は 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。I-1（申請のある落とし物の一覧）・I-2（申請の詳細）。I-3・I-4（承認・却下）は AdminActionController にある。
 */
@RestController
@RequestMapping("/api/admin/applications")
public class AdminApplicationController {

    private final AdminAuthService adminAuthService;
    private final ApplicationRepository applicationRepository;
    private final ApplicationImageRepository applicationImageRepository;
    private final HandoverRepository handoverRepository;
    private final LostItemPostRepository lostItemPostRepository;
    private final UserRepository userRepository;
    private final PostViewService postViewService;
    private final PostImageService postImageService;

    /** 承認待ちの申請状況（applications.application_status） */
    private static final String PENDING = "PENDING";

    public AdminApplicationController(AdminAuthService adminAuthService, ApplicationRepository applicationRepository,
            ApplicationImageRepository applicationImageRepository, HandoverRepository handoverRepository,
            LostItemPostRepository lostItemPostRepository, UserRepository userRepository,
            PostViewService postViewService, PostImageService postImageService) {
        this.adminAuthService = adminAuthService;
        this.applicationRepository = applicationRepository;
        this.applicationImageRepository = applicationImageRepository;
        this.handoverRepository = handoverRepository;
        this.lostItemPostRepository = lostItemPostRepository;
        this.userRepository = userRepository;
        this.postViewService = postViewService;
        this.postImageService = postImageService;
    }

    /**
     * I-1 受け取り申請のある落とし物の一覧（G049）: GET /api/admin/applications
     * 「承認待ち」（PENDING）の申請が1件以上ある落とし物を、投稿日時の新しい順に返す。
     * applicationCount は、その落とし物への承認待ちの申請の件数。
     * 12/18 ユーザー決定: 承認・却下した申請は、この一覧に出さない（承認したものは受け渡し物一覧に出る。
     *   却下したものは操作できないので、出しても意味がない）。【仮】並び順は設計書に無い
     */
    @GetMapping
    public ResponseEntity<?> list(@SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        Map<Integer, Long> countByPostId = applicationRepository.findAll().stream()
                .filter(a -> PENDING.equals(a.getApplicationStatus())) // 12/18: 承認待ちだけ
                .collect(Collectors.groupingBy(Application::getPostId, Collectors.counting()));
        Map<Integer, LostItemPost> posts = postViewService.postsById(countByPostId.keySet());
        Map<Integer, ItemListResponse> items = postViewService.toItems(posts.values());

        return ResponseEntity.ok(posts.values().stream()
                .sorted(Comparator.comparing(LostItemPost::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(post -> new AdminDtos.ApplicationItem(items.get(post.getPostId()),
                        countByPostId.get(post.getPostId())))
                .toList());
    }

    /**
     * I-2 申請の詳細（G050）: GET /api/admin/applications/{postId}
     * ※ URL の数字は「申請ID」ではなく「落とし物の投稿ID」（G050 は、1つの落とし物への申請をまとめて見る画面）
     * 成功 200: { "item": 落とし物, "applications": [ 承認待ちの申請（申請日時の新しい順）… ] }
     * 12/18: 承認・却下した申請は返さない（一覧 I-1 と同じ。画面 G050 は、どの申請にも承認・却下のボタンを出すため）
     * 落とし物が無い 404: NOT_FOUND
     */
    @GetMapping("/{postId}")
    public ResponseEntity<?> detail(@PathVariable Integer postId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<LostItemPost> post = lostItemPostRepository.findById(postId);
        if (post.isEmpty()) {
            return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "落とし物が見つかりません。");
        }
        List<Application> applications = applicationRepository.findByPostIdOrderByCreatedAtDesc(postId).stream()
                .filter(a -> PENDING.equals(a.getApplicationStatus())) // 12/18: 承認待ちだけ
                .toList();
        Map<Integer, User> users = userRepository.findAllById(
                applications.stream().map(Application::getUserId).distinct().toList()).stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity()));
        Map<Integer, Handover> handovers = applications.isEmpty() ? Map.of()
                : handoverRepository.findByApplicationIdIn(
                        applications.stream().map(Application::getApplicationId).toList()).stream()
                        .collect(Collectors.toMap(Handover::getApplicationId, Function.identity(), (a, b) -> a));

        List<AdminDtos.ApplicationEntry> entries = applications.stream().map(a -> {
            User user = users.get(a.getUserId());
            Handover handover = handovers.get(a.getApplicationId());
            List<String> images = applicationImageRepository.findByApplicationIdOrderByImageNumberAsc(a.getApplicationId())
                    .stream().map(image -> ImageUrls.application(image.getApplicationImageId())).toList(); // URL は ImageUrls の決まり（12/17）
            return new AdminDtos.ApplicationEntry(
                    a.getApplicationId(),
                    a.getApplicationStatus(),
                    user == null ? "" : user.getEmail(),
                    user == null ? "" : user.getNickname(),
                    a.getLostDetail(),
                    a.getItemFeatures(),
                    images,
                    a.getCreatedAt(),
                    handover == null ? null : handover.getPickupEndAt());
        }).toList();

        ItemListResponse item = ItemListResponse.from(post.get(), postImageService.urlsOf(postId));
        return ResponseEntity.ok(new AdminDtos.ApplicationDetail(item, entries));
    }
}
