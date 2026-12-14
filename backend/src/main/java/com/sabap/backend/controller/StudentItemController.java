package com.sabap.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.entity.PostImage;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.repository.PostImageRepository;

/**
 * 学生用の落とし物の API（窓口）。
 * パスは内部設計書 第7章の仮（/api/student/items）。フロントの api/items.js の getItems が、ここに頼みに来る。
 *
 * 12/13 作成（仮）。いまは B-1（一覧）だけ。
 */
@RestController
@RequestMapping("/api/student/items")
public class StudentItemController {

    private final LostItemPostRepository lostItemPostRepository;
    private final PostImageRepository postImageRepository;

    // Spring が、repository を自動で渡してくれる（コンストラクターで受け取る書き方）
    public StudentItemController(LostItemPostRepository lostItemPostRepository,
            PostImageRepository postImageRepository) {
        this.lostItemPostRepository = lostItemPostRepository;
        this.postImageRepository = postImageRepository;
    }

    /**
     * B-1 落とし物一覧（G011 ホーム・G016 検索結果）
     * GET /api/student/items
     *
     * 公開中の投稿（is_public = true）だけを、新しく投稿された順に返す。
     * 管理者に非表示にされた投稿は出さない（第3.0版）。
     *
     * 【まだやっていないこと（仮）】
     * - キーワード検索（?keyword=）・カテゴリー（?category=）の絞り込み。いまは付けても全件を返す
     *   （G011 は全件を取って、カテゴリーの絞り込みは画面の中でしている。G016 の検索は、あとで足す）
     * - ログインしているかのチェック（ログインの方式が未定のため）
     * - 写真は投稿1件ごとに DB に聞いている。件数が多くて遅くなったら、まとめて取る形に直す
     */
    @GetMapping
    public List<ItemListResponse> list() {
        List<LostItemPost> posts = lostItemPostRepository.findByIsPublicTrueOrderByCreatedAtDesc();
        return posts.stream()
                .map(post -> ItemListResponse.from(post, findImagePaths(post.getPostId())))
                .toList();
    }

    /** 投稿の写真のパスを、image_number の順に並べて返す */
    private List<String> findImagePaths(Integer postId) {
        return postImageRepository.findByPostIdOrderByImageNumberAsc(postId).stream()
                .map(PostImage::getImagePath)
                .toList();
    }
}
