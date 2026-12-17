package com.sabap.backend.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.dto.MyPostResponse;
import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.service.PostImageService;
import com.sabap.backend.service.StudentPostService;

/**
 * 学生の「自分の投稿」の API（窓口）。フロントの api/myPosts.js が、ここに頼みに来る。
 * どれも、ログインしていないと 401 NOT_LOGGED_IN。
 *
 * 12/14 作成。G-1（一覧）・G-2（詳細）・G-4（削除）。G-3（編集）は StudentUploadController にある（12/17）。
 */
@RestController
@RequestMapping("/api/student/my-items")
public class StudentMyItemController {

    private final LostItemPostRepository lostItemPostRepository;
    private final ApplicationRepository applicationRepository;
    private final PostImageService postImageService;
    private final StudentPostService studentPostService;

    public StudentMyItemController(LostItemPostRepository lostItemPostRepository,
            ApplicationRepository applicationRepository, PostImageService postImageService,
            StudentPostService studentPostService) {
        this.lostItemPostRepository = lostItemPostRepository;
        this.applicationRepository = applicationRepository;
        this.postImageService = postImageService;
        this.studentPostService = studentPostService;
    }

    /**
     * G-1 自分の投稿一覧（G027）: GET /api/student/my-items
     * 成功 200: 自分の投稿の配列（投稿日時の新しい順。非表示にされた投稿も含む）
     */
    @GetMapping
    public ResponseEntity<?> list(
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        List<LostItemPost> posts = lostItemPostRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<Integer> postIds = posts.stream().map(LostItemPost::getPostId).toList();

        // 写真と「申請があるか」は、全部の投稿の分を1回でまとめて取る
        Map<Integer, List<String>> images = postImageService.urlsByPostId(postIds);
        Set<Integer> postIdsWithApplication = postIds.isEmpty() ? Set.of()
                : applicationRepository.findByPostIdIn(postIds).stream()
                        .map(Application::getPostId)
                        .collect(Collectors.toSet());

        return ResponseEntity.ok(posts.stream()
                .map(post -> MyPostResponse.from(post,
                        images.getOrDefault(post.getPostId(), List.of()),
                        postIdsWithApplication.contains(post.getPostId())))
                .toList());
    }

    /**
     * G-2 自分の投稿の詳細（G028・G029）: GET /api/student/my-items/{postId}
     * 成功 200: 一覧と同じ項目
     * 無い・自分の投稿ではない 404: NOT_FOUND（他人の投稿があるかどうかも分からないように、同じ返事にする）
     */
    @GetMapping("/{postId}")
    public ResponseEntity<?> detail(@PathVariable Integer postId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<LostItemPost> found = findMyPost(postId, userId);
        if (found.isEmpty()) {
            return notFound();
        }
        LostItemPost post = found.get();
        return ResponseEntity.ok(MyPostResponse.from(post,
                postImageService.urlsOf(postId),
                applicationRepository.existsByPostId(postId)));
    }

    /**
     * G-4 投稿の削除（G028 の D001「確認」）: DELETE /api/student/my-items/{postId}
     * 成功 204（中身なし）
     * 無い・自分の投稿ではない 404: NOT_FOUND
     * 削除できない 409: NOT_DELETABLE（学生厚生に到着済みなど、未到着ではない／受け取り申請がある）
     *   削除できる条件は、画面（G028）と同じ: 「学生厚生未到着」で、受け取り申請がないときだけ（要件定義書 4.1。要確認）
     * 投稿を消すと、写真（post_images）なども DB の CASCADE で一緒に消える。
     * 写真のファイルも、DB の削除が確定してから消す（12/17。StudentPostService.deletePosts）
     */
    @DeleteMapping("/{postId}")
    public ResponseEntity<?> delete(@PathVariable Integer postId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        if (userId == null) {
            return ErrorResponse.notLoggedIn();
        }
        Optional<LostItemPost> found = findMyPost(postId, userId);
        if (found.isEmpty()) {
            return notFound();
        }
        LostItemPost post = found.get();
        if (!"NOT_ARRIVED".equals(post.getItemStatus()) || applicationRepository.existsByPostId(postId)) {
            return ErrorResponse.of(HttpStatus.CONFLICT, "NOT_DELETABLE",
                    "学生厚生に到着済みか、受け取り申請があるため削除できません。");
        }
        studentPostService.deletePosts(List.of(post));
        return ResponseEntity.noContent().build();
    }

    /** 自分の投稿だけを探す（他人の投稿なら空） */
    private Optional<LostItemPost> findMyPost(Integer postId, Integer userId) {
        return lostItemPostRepository.findById(postId)
                .filter(post -> userId.equals(post.getUserId()));
    }

    private static ResponseEntity<ErrorResponse> notFound() {
        return ErrorResponse.of(HttpStatus.NOT_FOUND, "NOT_FOUND", "投稿が見つかりません。");
    }
}
