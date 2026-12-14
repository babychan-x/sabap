package com.sabap.backend.service;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.LostItemPostRepository;

/**
 * 申請・通知・メッセージに付ける「対象の落とし物（post）」を、画面に返す形（ItemListResponse）でまとめて作る。
 * 投稿と写真を1回ずつまとめて DB から取る（1件ごとに DB に聞くと遅くなるため）。
 *
 * 12/14 作成。
 */
@Service
public class PostViewService {

    private final LostItemPostRepository lostItemPostRepository;
    private final PostImageService postImageService;

    public PostViewService(LostItemPostRepository lostItemPostRepository, PostImageService postImageService) {
        this.lostItemPostRepository = lostItemPostRepository;
        this.postImageService = postImageService;
    }

    /** 投稿ID → 投稿（entity）の表。消された投稿は表に入っていない */
    public Map<Integer, LostItemPost> postsById(Collection<Integer> postIds) {
        if (postIds.isEmpty()) {
            return Map.of();
        }
        return lostItemPostRepository.findAllById(postIds).stream()
                .collect(Collectors.toMap(LostItemPost::getPostId, Function.identity()));
    }

    /** 投稿（entity）を、写真を付けて画面に返す形にする。投稿ID → 画面に返す形 の表 */
    public Map<Integer, ItemListResponse> toItems(Collection<LostItemPost> posts) {
        Map<Integer, List<String>> images = postImageService.urlsByPostId(
                posts.stream().map(LostItemPost::getPostId).toList());
        return posts.stream()
                .map(post -> ItemListResponse.from(post, images.getOrDefault(post.getPostId(), List.of())))
                .collect(Collectors.toMap(ItemListResponse::postId, Function.identity()));
    }

    /** 投稿ID → 画面に返す形 の表（postsById と toItems をまとめたもの）。消された投稿は表に入っていない */
    public Map<Integer, ItemListResponse> itemsById(Collection<Integer> postIds) {
        return toItems(postsById(postIds).values());
    }
}
