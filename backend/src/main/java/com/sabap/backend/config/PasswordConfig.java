package com.sabap.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * パスワードのハッシュ化（元に戻せない文字列にすること）に使う部品を、Spring に登録する。
 * pom.xml の spring-security-crypto は「道具だけ」のライブラリなので、自動では登録されない。ここで自分で登録する。
 *
 * 使い方（PasswordEncoder をコンストラクターで受け取って使う）:
 *   passwordEncoder.encode(生のパスワード)              → DB の password_hash に保存する文字列を作る（新規登録・変更・再設定）
 *   passwordEncoder.matches(入力されたパスワード, DBの値) → 合っていれば true（ログイン・変更前の確認）
 * BCrypt は、同じパスワードでも毎回ちがう文字列になる。なので「ハッシュ化して比べる」のではなく、必ず matches を使う。
 *
 * 12/14 作成。
 */
@Configuration
public class PasswordConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
