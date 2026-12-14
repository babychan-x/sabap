package com.sabap.backend.service;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sabap.backend.entity.User;
import com.sabap.backend.repository.UserRepository;

/**
 * 学生のログイン・パスワードまわりの処理（中身）。
 * コントローラー（窓口）はリクエストの受け取りと返事だけをして、判断はここでする。
 *
 * 12/14 作成。A-1（ログイン）・A-8（パスワード変更）。
 */
@Service
public class StudentAuthService {

    private final UserRepository userRepository;
    private final PasswordService passwordService;

    public StudentAuthService(UserRepository userRepository, PasswordService passwordService) {
        this.userRepository = userRepository;
        this.passwordService = passwordService;
    }

    /**
     * A-1 ログイン: メールアドレスとパスワードを、登録情報（users）と照合する（設計書 G001 イベント1）。
     * 一致すればその学生を返す。一致しなければ空（Optional.empty()）を返す。
     * どちらが違ったか（メール／パスワード／未認証）は、呼び出した側に区別させない（G001: ID・パスワードのどちらが誤りかは区別しない）。
     */
    public Optional<User> login(String email, String password) {
        Optional<User> found = userRepository.findByEmail(email);
        String hash = found.map(User::getPasswordHash).orElse(null);
        if (!passwordService.matches(password, hash)) {
            return Optional.empty();
        }
        // メールの確認が終わっていない人はログインさせない（users.email_verified = false）
        if (!found.get().isEmailVerified()) {
            return Optional.empty();
        }
        return found;
    }

    /**
     * A-8 パスワード変更（設計書 G025 イベント5・6）: 現在のパスワードを確かめてから、新しいパスワードのハッシュを保存する。
     * @Transactional: 途中で失敗したら、DB への書き込みを全部取り消す
     */
    @Transactional
    public PasswordChangeResult changePassword(Integer userId, String currentPassword, String newPassword) {
        Optional<User> found = userRepository.findById(userId);
        if (found.isEmpty()) {
            return PasswordChangeResult.ACCOUNT_NOT_FOUND;
        }
        User user = found.get();
        if (!PasswordService.isValidLength(currentPassword)
                || !passwordService.matches(currentPassword, user.getPasswordHash())) {
            return PasswordChangeResult.WRONG_PASSWORD;
        }
        if (!passwordService.isValidNewPassword(newPassword)) {
            return PasswordChangeResult.INVALID_NEW_PASSWORD;
        }
        user.setPasswordHash(passwordService.hash(newPassword));
        userRepository.save(user);
        return PasswordChangeResult.CHANGED;
    }
}
