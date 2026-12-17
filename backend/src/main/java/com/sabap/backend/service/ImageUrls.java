package com.sabap.backend.service;

import java.util.Optional;

/**
 * 画面に返す写真の URL の決まり（12/17 チームで決定）。
 * URL には写真の番号（DB の ID）だけを出し、本当のファイルの場所・名前は出さない。
 * ブラウザがこの URL を開くと、ImageController が「見てよい人か」を確かめてから、写真を返す。
 *
 *   投稿の写真: /api/images/posts/{post_images.post_image_id}
 *   申請の写真: /api/images/applications/{application_images.application_image_id}
 */
public final class ImageUrls {

    public static final String POST_PREFIX = "/api/images/posts/";
    public static final String APPLICATION_PREFIX = "/api/images/applications/";

    private ImageUrls() {
    }

    public static String post(Integer postImageId) {
        return POST_PREFIX + postImageId;
    }

    public static String application(Integer applicationImageId) {
        return APPLICATION_PREFIX + applicationImageId;
    }

    /**
     * 投稿の写真の URL から、写真の番号を取り出す（G-3 編集の「そのまま残す写真」で使う）。
     * 形が違えば空。
     */
    public static Optional<Integer> parsePostImageId(String url) {
        if (url == null) {
            return Optional.empty();
        }
        int at = url.lastIndexOf(POST_PREFIX);
        if (at < 0) {
            return Optional.empty();
        }
        try {
            return Optional.of(Integer.valueOf(url.substring(at + POST_PREFIX.length())));
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }
}
