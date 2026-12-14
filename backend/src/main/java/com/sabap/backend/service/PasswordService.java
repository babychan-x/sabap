package com.sabap.backend.service;

import java.util.regex.Pattern;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * パスワードの照合・ハッシュ化・ルールのチェック（学生用と管理者用で共通）。
 * 学生用（StudentAuthService）と管理者用（AdminAuthService）が、同じ処理を2回書かないように、ここにまとめた。
 *
 * 12/14 作成。
 */
@Service
public class PasswordService {

    /**
     * 新しいパスワードのルール（設計書 G004・G009・G025・G043・G046・G062: 半角英字・数字を含む8〜64文字。
     * 使える記号は画面の説明文の !@_#$%&*）。フロントの PASSWORD_PATTERN と同じ。
     */
    private static final Pattern NEW_PASSWORD_PATTERN =
            Pattern.compile("^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9!@_#$%&*]{8,64}$");

    private final PasswordEncoder passwordEncoder;

    // 登録されていないメールアドレスのときにも、照合（matches）を1回するための見本のハッシュ。
    // 登録されていないとすぐ返事をして、登録されていると照合の時間がかかる…という差があると、
    // 返事の速さで「このメールアドレスは登録済み」と他人に分かってしまう。それを防ぐため。
    private final String dummyHash;

    public PasswordService(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
        this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
    }

    /**
     * 入力されたパスワードが、DB の password_hash と合っているか。
     * passwordHash が null（その人が見つからなかった）でも、時間をそろえるために照合を1回して false を返す。
     */
    public boolean matches(String rawPassword, String passwordHash) {
        if (passwordHash == null) {
            passwordEncoder.matches(rawPassword, dummyHash); // 結果は使わない（上の dummyHash の説明）
            return false;
        }
        return passwordEncoder.matches(rawPassword, passwordHash);
    }

    /** DB の password_hash に保存する文字列を作る（新規登録・パスワード変更・再設定で使う） */
    public String hash(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    /** 新しく設定するパスワードが、ルールに合っているか */
    public boolean isValidNewPassword(String rawPassword) {
        return rawPassword != null && NEW_PASSWORD_PATTERN.matcher(rawPassword).matches();
    }

    /** ログインや「現在のパスワード」の入力として、形がおかしくないか（設計書 G001・G040・G025・G062: 8〜64文字） */
    public static boolean isValidLength(String rawPassword) {
        return rawPassword != null && rawPassword.length() >= 8 && rawPassword.length() <= 64;
    }
}
