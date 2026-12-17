package com.sabap.backend.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * メールのリンクに付ける「トークン」（推測できない長い文字列）を作る係（12/17 作成）。
 *
 *   メールに書く : トークンそのもの（例: https://…/signup/form?token=Xy7…）
 *   DB に入れる  : トークンの SHA-256（64文字の16進数。email_verifications・admin_invites の token_hash）
 * DB にはトークンそのものを入れないので、もし DB の中身が漏れても、リンクを作り直されることはない。
 */
public final class LinkTokens {

    private static final SecureRandom RANDOM = new SecureRandom();

    private LinkTokens() {
    }

    /** 新しいトークン（32バイトの乱数を、URL に入れても大丈夫な文字にしたもの。43文字） */
    public static String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** トークンの SHA-256（DB の token_hash と比べる） */
    public static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e); // Java には必ずある
        }
    }
}
