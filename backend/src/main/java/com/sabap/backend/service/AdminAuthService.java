package com.sabap.backend.service;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sabap.backend.entity.Admin;
import com.sabap.backend.repository.AdminRepository;

/**
 * 管理者のログイン・パスワードまわりの処理（中身）。学生用（StudentAuthService）と同じ作り。
 *
 * 12/14 作成。H-1（ログイン）・H-8（パスワード変更）。
 */
@Service
public class AdminAuthService {

    private final AdminRepository adminRepository;
    private final PasswordService passwordService;

    public AdminAuthService(AdminRepository adminRepository, PasswordService passwordService) {
        this.adminRepository = adminRepository;
        this.passwordService = passwordService;
    }

    /**
     * H-1 ログイン: メールアドレスとパスワードを、登録情報（admins）と照合する（設計書 G040 イベント1）。
     * 一致すればその管理者を返す。一致しなければ空を返す（どちらが違ったかは区別しない）。
     * 無効化された管理者（admins.is_active = false。12/14 追加の列）もログインできない（設計書 G040）。
     * 返事は、パスワードが違うときと同じ（無効化されたことも区別しない）。
     */
    public Optional<Admin> login(String email, String password) {
        Optional<Admin> found = adminRepository.findByEmail(email);
        String hash = found.map(Admin::getPasswordHash).orElse(null);
        if (!passwordService.matches(password, hash)) {
            return Optional.empty();
        }
        if (!found.get().isActive()) {
            return Optional.empty();
        }
        return found;
    }

    /**
     * ログイン中の管理者が、いまも有効か（DB にいて、is_active = true か）。
     * ログインしたあとで無効化されたら、次の操作から使えなくするために、ログインが必要な管理者用 API で確かめる
     * （セッションを選んだ理由の「無効化がすぐ効く」）。
     * adminId が null（ログインしていない）なら空。管理者用 API の最初に、こう書く:
     *   if (adminAuthService.findActive(adminId).isEmpty()) return ErrorResponse.notLoggedIn();
     */
    public Optional<Admin> findActive(Integer adminId) {
        if (adminId == null) {
            return Optional.empty();
        }
        return adminRepository.findById(adminId).filter(Admin::isActive);
    }

    /**
     * H-8 パスワード変更（設計書 G062 イベント5・6）: 現在のパスワードを確かめてから、新しいパスワードのハッシュを保存する。
     */
    @Transactional
    public PasswordChangeResult changePassword(Integer adminId, String currentPassword, String newPassword) {
        Optional<Admin> found = findActive(adminId); // 無効化された管理者は、ログインしていないのと同じ扱い
        if (found.isEmpty()) {
            return PasswordChangeResult.ACCOUNT_NOT_FOUND;
        }
        Admin admin = found.get();
        if (!PasswordService.isValidLength(currentPassword)
                || !passwordService.matches(currentPassword, admin.getPasswordHash())) {
            return PasswordChangeResult.WRONG_PASSWORD;
        }
        if (!passwordService.isValidNewPassword(newPassword)) {
            return PasswordChangeResult.INVALID_NEW_PASSWORD;
        }
        admin.setPasswordHash(passwordService.hash(newPassword));
        adminRepository.save(admin);
        return PasswordChangeResult.CHANGED;
    }
}
