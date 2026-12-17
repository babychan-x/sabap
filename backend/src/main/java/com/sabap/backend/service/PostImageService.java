package com.sabap.backend.service;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.sabap.backend.entity.PostImage;
import com.sabap.backend.repository.PostImageRepository;

/**
 * 投稿の写真（post_images）を取り出して、画面に返す形（postImageUrls）にする。
 * 落とし物一覧・詳細、自分の投稿、申請、通知など、投稿の写真を返す API で共通に使う。
 *
 * 12/14 作成。
 */
@Service
public class PostImageService {

    private final PostImageRepository postImageRepository;

    public PostImageService(PostImageRepository postImageRepository) {
        this.postImageRepository = postImageRepository;
    }

    /** 1件の投稿の写真（image_number の順） */
    public List<String> urlsOf(Integer postId) {
        return postImageRepository.findByPostIdOrderByImageNumberAsc(postId).stream()
                .map(PostImageService::toUrl)
                .toList();
    }

    /**
     * いくつかの投稿の写真を、1回で DB から取る。投稿ID → 写真の一覧 の表にして返す。
     * 写真が無い投稿は、表に入っていない（使う側で List.of() にする）。
     */
    public Map<Integer, List<String>> urlsByPostId(Collection<Integer> postIds) {
        if (postIds.isEmpty()) {
            return Map.of();
        }
        return postImageRepository.findByPostIdInOrderByImageNumberAsc(postIds).stream()
                .collect(Collectors.groupingBy(PostImage::getPostId, LinkedHashMap::new,
                        Collectors.mapping(PostImageService::toUrl, Collectors.toList())));
    }

    /**
     * 写真の行を、画面に返す URL にする（12/17 決定: /api/images/posts/{写真の番号}。ImageUrls を参照）。
     * ファイルの場所（image_path）は、ブラウザに見せない。
     */
    static String toUrl(PostImage image) {
        return ImageUrls.post(image.getPostImageId());
    }
}
