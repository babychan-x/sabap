package com.sabap.backend.controller;

import java.util.List;
import java.util.Map;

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
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.PostImageService;
import com.sabap.backend.service.PostViewService;

/**
 * 管理者用の投稿（落とし物）の API（窓口）。フロント（frontend-admin）の api/posts.js が、ここに頼みに来る。
 * どれも、ログインしていない・無効化された管理者は 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。M-1（一覧）・M-2（詳細）。M-3・M-4（非表示・解除）は AdminActionController にある。
 */
@RestController
@RequestMapping("/api/admin/items")
public class AdminItemController {

    private final AdminAuthService adminAuthService;
    private final LostItemPostRepository lostItemPostRepository;
    private final PostViewService postViewService;
    private final PostImageService postImageService;

    public AdminItemController(AdminAuthService adminAuthService, LostItemPostRepository lostItemPostRepository,
            PostViewService postViewService, PostImageService postImageService) {
        this.adminAuthService = adminAuthService;
        this.lostItemPostRepository = lostItemPostRepository;
        this.postViewService = postViewService;
        this.postImageService = postImageService;
    }

    /**
     * M-1 投稿一覧（G060）: GET /api/admin/items?hidden=true|false
     * hidden=false（または無し）: 公開中の投稿 ／ hidden=true: 非表示にした投稿。どちらも投稿日時の新しい順
     */
    @GetMapping
    public ResponseEntity<?> list(@RequestParam(defaultValue = "false") boolean hidden,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        List<LostItemPost> posts = lostItemPostRepository.findByIsPublicOrderByCreatedAtDesc(!hidden);
        Map<Integer, ItemListResponse> items = postViewService.toItems(posts);
        return ResponseEntity.ok(posts.stream()
                .map(post -> new AdminDtos.Item(items.get(post.getPostId()), AdminDtos.ALWAYS_READ))
                .toList());
    }

    /**
     * M-2 投稿の詳細（G061）: GET /api/admin/items/{postId}
     * 無い 404: NOT_FOUND
     */
    @GetMapping("/{postId}")
    public ResponseEntity<?> detail(@PathVariable Integer postId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        if (adminAuthService.findActive(adminId).isEmpty()) {
            return ErrorResponse.notLoggedIn();
        }
        return lostItemPostRepository.findById(postId)
                .<ResponseEntity<?>>map(post -> ResponseEntity.ok(new AdminDtos.Item(
                        ItemListResponse.from(post, postImageService.urlsOf(postId)), AdminDtos.ALWAYS_READ)))
                .orElseGet(() -> ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "投稿が見つかりません。"));
    }
}
