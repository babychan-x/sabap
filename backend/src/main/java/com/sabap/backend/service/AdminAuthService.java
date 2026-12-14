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
     * 【仮】設計書 G040 では「無効化された管理者」もログインできない。でも、admins に無効化を記録する列がまだ無いので、
     *       いまはチェックしていない（docs/api_table_map.md 確認事項 4）。列ができたら、ここでチェックする。
     */
    public Optional<Admin> login(String email, String password) {
        Optional<Admin> found = adminRepository.findByEmail(email);
        String hash = found.map(Admin::getPasswordHash).orElse(null);
        if (!passwordService.matches(password, hash)) {
            return Optional.empty();
        }
        return found;
    }

    /**
     * H-8 パスワード変更（設計書 G062 イベント5・6）: 現在のパスワードを確かめてから、新しいパスワードのハッシュを保存する。
     */
    @Transactional
    public PasswordChangeResult changePassword(Integer adminId, String currentPassword, String newPassword) {
        Optional<Admin> found = adminRepository.findById(adminId);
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
