package com.sabap.backend.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.sabap.backend.entity.EmailVerification;
import com.sabap.backend.repository.EmailVerificationRepository;

/**
 * メールで送るリンク（email_verifications の行）を、作る・確かめる・使用済みにする係（12/17 作成）。
 * 学生の新規登録・学生のパスワード再設定・管理者のパスワード再設定で共通に使う。
 * （管理者の招待は admin_invites という別の表なので、AdminAccountMailService が自分で扱う）
 */
@Service
public class VerificationLinkService {

    /** 【仮】同じアドレス・同じ目的で、この秒数のうちに2通目は送らない（いたずらで何通も送られないように） */
    public static final int RESEND_WAIT_SECONDS = 60;

    /** メールアドレスの形（ざっくり。@ の前後に文字があり、ドメインに . がある） */
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final EmailVerificationRepository verificationRepository;

    public VerificationLinkService(EmailVerificationRepository verificationRepository) {
        this.verificationRepository = verificationRepository;
    }

    /**
     * メールアドレスを、前後の空白を消して小文字にそろえる。形がおかしい・254文字より長いと 400 INVALID_INPUT。
     * 【仮】小文字にそろえる（大学のアドレスは小文字のため）。
     */
    public static String normalizeEmail(String rawEmail) {
        String email = rawEmail == null ? "" : rawEmail.strip().toLowerCase(Locale.ROOT);
        if (email.length() > 254 || !EMAIL.matcher(email).matches()) {
            throw invalid("メールアドレスの形が正しくありません。");
        }
        return email;
    }

    /** このアドレス・目的で、少し前にメールを送ったばかりか */
    public boolean sentRecently(String email, String purpose) {
        return verificationRepository.findByEmailAndPurposeOrderBySentAtDesc(email, purpose).stream()
                .findFirst()
                .map(v -> v.getSentAt() != null
                        && v.getSentAt().isAfter(LocalDateTime.now().minusSeconds(RESEND_WAIT_SECONDS)))
                .orElse(false);
    }

    /** 新しいリンクを作って DB に記録し、メールに書くトークンを返す（DB にはトークンの SHA-256 だけを入れる） */
    public String issue(String email, String purpose, LocalDateTime expiresAt) {
        String token = LinkTokens.newToken();
        EmailVerification v = new EmailVerification();
        v.setEmail(email);
        v.setPurpose(purpose);
        v.setTokenHash(LinkTokens.hash(token));
        v.setExpiresAt(expiresAt);
        verificationRepository.save(v);
        return token;
    }

    /**
     * 使えるリンクか。期限の判定はここ（サーバー）でする。だめなときは、理由ごとに次のエラー（どれも 400）:
     *   無い・目的が違う・あとで同じアドレスに新しいリンクを発行した（古いリンクは無効） → LINK_INVALID
     *   登録・再設定に使った（再利用できない）                                        → LINK_USED
     *   有効期限（発行した時から30分）を過ぎた                                        → LINK_EXPIRED
     */
    public EmailVerification findValid(String token, String purpose) {
        return findValid(token, purpose, false);
    }

    /**
     * findValid と同じだが、リンクの行に鍵をかけて読む（12/17）。登録・再設定の実行（使用済みにする処理）で使う。
     * ボタンが2回押されて同時に届いても、2回目は1回目が終わるのを待ってから確かめるので LINK_USED になる。
     * （読み取り専用の @Transactional(readOnly = true) の中では使えない）
     */
    public EmailVerification findValidForUpdate(String token, String purpose) {
        return findValid(token, purpose, true);
    }

    private EmailVerification findValid(String token, String purpose, boolean forUpdate) {
        if (token == null || token.isBlank()) {
            throw linkInvalid();
        }
        String hash = LinkTokens.hash(token);
        EmailVerification v = (forUpdate
                ? verificationRepository.findByTokenHashForUpdate(hash)
                : verificationRepository.findByTokenHash(hash))
                .filter(found -> purpose.equals(found.getPurpose()))
                .orElseThrow(VerificationLinkService::linkInvalid);
        if (v.isVerified()) {
            throw linkUsed();
        }
        // 再発行したら、前のリンクは無効（verification_id は発行した順に大きくなる）
        if (verificationRepository.existsByEmailAndPurposeAndVerificationIdGreaterThan(
                v.getEmail(), v.getPurpose(), v.getVerificationId())) {
            throw linkInvalid();
        }
        if (!v.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw linkExpired();
        }
        return v;
    }

    /** リンクを使用済みにする（同じリンクは、もう使えない） */
    public void markUsed(EmailVerification v) {
        v.setVerified(true);
        v.setVerifiedAt(LocalDateTime.now());
        verificationRepository.save(v);
    }

    /** 画面のアドレス ＋ パス ＋ ?token=… */
    public static String link(String baseUrl, String path, String token) {
        return baseUrl.replaceAll("/+$", "") + path + "?token=" + URLEncoder.encode(token, StandardCharsets.UTF_8);
    }

    /** リンクが無い・使えない（新しいリンクを発行した、など） */
    public static ApiException linkInvalid() {
        return new ApiException(HttpStatus.BAD_REQUEST, "LINK_INVALID", "このリンクは無効です。");
    }

    /** リンクは使用済み（登録・再設定が完了したリンクは、もう使えない） */
    public static ApiException linkUsed() {
        return new ApiException(HttpStatus.BAD_REQUEST, "LINK_USED", "このリンクは使用済みです。");
    }

    /** リンクの有効期限切れ（画面は、もう一度メールを送るよう促す） */
    public static ApiException linkExpired() {
        return new ApiException(HttpStatus.BAD_REQUEST, "LINK_EXPIRED",
                "リンクの有効期限が切れています。もう一度メールを送信して、新しいリンクを発行してください。");
    }

    public static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_INPUT", message);
    }

    /** 新しく設定するパスワードのルール違反（どの画面も同じ文） */
    public static ApiException invalidPassword() {
        return invalid("パスワードは、英字と数字を両方使って8〜64文字で入力してください。");
    }
}
