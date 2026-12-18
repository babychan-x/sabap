package com.sabap.backend.controller;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Stream;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.ItemDetailResponse;
import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.service.PostImageService;

/**
 * 学生用の落とし物の API（窓口）。
 * パスは内部設計書 第7章の仮（/api/student/items）。フロントの api/items.js が、ここに頼みに来る。
 *
 * 12/13 作成（仮）。B-1（一覧）。
 * 12/14 B-1 にキーワード・カテゴリーの絞り込みを足した。B-2（詳細）を足した。
 */
@RestController
@RequestMapping("/api/student/items")
public class StudentItemController {

    private final LostItemPostRepository lostItemPostRepository;
    private final ApplicationRepository applicationRepository;
    private final PostImageService postImageService;

    // Spring が、repository などを自動で渡してくれる（コンストラクターで受け取る書き方）
    public StudentItemController(LostItemPostRepository lostItemPostRepository,
            ApplicationRepository applicationRepository, PostImageService postImageService) {
        this.lostItemPostRepository = lostItemPostRepository;
        this.applicationRepository = applicationRepository;
        this.postImageService = postImageService;
    }

    /**
     * B-1 落とし物一覧・検索（G011・G016）: GET /api/student/items?category=&keyword=
     * 公開中（is_public = true）の投稿を、投稿日時の新しい順に返す。
     * category: カテゴリーが同じものだけ（空なら全部）
     * keyword : 落とし物名・カテゴリー・号館・階数・特徴のどれかに含むものだけ（大文字・小文字は区別しない。空なら全部）
     *           発見場所の詳細は探さない（12/17。検索の結果から、見せない詳細の中身が推測できてしまうため）
     *           【仮】どの項目を探すかは設計書に無い。フロントの仮データ（api/items.js の getItems）と同じにした
     * 発見場所の詳細は、投稿者本人の投稿のときだけ入れる（ほかの人には空文字。12/17）
     * ログインしていない 401: NOT_LOGGED_IN（12/17。学内の人だけが使うシステムのため。前は【仮】でログインなしでも見られた）
     */
    @GetMapping
    public ResponseEntity<?> list(
            @RequestParam(defaultValue = "") String category,
            @RequestParam(defaultValue = "") String keyword,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        String word = keyword.trim().toLowerCase(Locale.ROOT);
        List<LostItemPost> posts = lostItemPostRepository.findByIsPublicTrueOrderByCreatedAtDesc().stream()
                .filter(post -> category.isEmpty() || category.equals(post.getCategory()))
                .filter(post -> word.isEmpty() || containsKeyword(post, word))
                .toList();

        // 写真は、全部の投稿の分を1回でまとめて取る（投稿1件ごとに DB に聞くと遅くなるため）
        Map<Integer, List<String>> images = postImageService.urlsByPostId(
                posts.stream().map(LostItemPost::getPostId).toList());
        return ResponseEntity.ok(posts.stream()
                .map(post -> ItemListResponse.forStudent(post, images.getOrDefault(post.getPostId(), List.of()), userId))
                .toList());
    }

    /** キーワードを含むか（B-1 の絞り込み） */
    private static boolean containsKeyword(LostItemPost post, String word) {
        return Stream.of(post.getItemName(), post.getCategory(), post.getBuilding(),
                post.getFloor(), post.getDescription())
                .filter(Objects::nonNull)
                .anyMatch(text -> text.toLowerCase(Locale.ROOT).contains(word));
    }

    /**
     * B-2 落とし物詳細（G017）: GET /api/student/items/{postId}
     * 成功 200: 一覧と同じ項目 ＋ myApplicationStatus（自分の申請の状況。無ければ null）
     * 無い 404: { "code": "NOT_FOUND", ... }
     * 【仮】非表示にされた投稿も返す（isHidden = true）。画面（G017）は「受け取り申請する」を出さない。
     *       通知や申請の画面から開かれることがあるため（CLAUDE.md §5）
     * ログインしていない 401: NOT_LOGGED_IN（12/17）
     * 発見場所の詳細は、投稿者本人のときだけ入れる（ほかの人には空文字。12/17）
     */
    @GetMapping("/{postId}")
    public ResponseEntity<?> detail(@PathVariable Integer postId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<LostItemPost> found = lostItemPostRepository.findById(postId);
        if (found.isEmpty()) {
            return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "落とし物が見つかりません。");
        }
        LostItemPost post = found.get();

        String myApplicationStatus = applicationRepository.findFirstByUserIdAndPostIdOrderByCreatedAtDesc(userId, postId)
                        .map(Application::getApplicationStatus)
                        .orElse(null);

        ItemListResponse item = ItemListResponse.forStudent(post, postImageService.urlsOf(postId), userId);
        boolean isMyPost = userId.equals(post.getUserId()); // 12/18: 自分の投稿には申請できない
        return ResponseEntity.ok(new ItemDetailResponse(item, myApplicationStatus, isMyPost));
    }
}
