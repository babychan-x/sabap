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
                .map(image -> toUrl(image.getImagePath()))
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
                        Collectors.mapping(image -> toUrl(image.getImagePath()), Collectors.toList())));
    }

    /**
     * DB の image_path を、画面に返す文字にする。
     * 【仮】12/14 の決定: image_path には相対パスを入れ、ファイルは VPS の /home/wsp/uploads/posts に置く。
     *       でも、ブラウザからそのファイルを開く方法（どの URL で配信するか）はまだ決まっていないので、いまはそのまま返す。
     *       決まったら、ここだけを直す（例: "/api/uploads/posts/" + 相対パス）。
     */
    static String toUrl(String imagePath) {
        return imagePath;
    }
}
