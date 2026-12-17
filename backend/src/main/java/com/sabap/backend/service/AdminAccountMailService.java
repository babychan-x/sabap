package com.sabap.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sabap.backend.entity.Admin;
import com.sabap.backend.entity.AdminInvite;
import com.sabap.backend.entity.EmailVerification;
import com.sabap.backend.repository.AdminInviteRepository;
import com.sabap.backend.repository.AdminRepository;

/**
 * 管理者の「メールで届くリンク」を使う処理（H-2〜H-6・L-1。12/17 作成）。
 *
 *   パスワード再設定 H-2 メールを送る → H-3 リンクを確かめる（G043 を開いたとき）→ H-4 再設定する
 *   招待             L-1 招待メールを送る（管理責任者だけ）→ H-5 リンクを確かめる（G045）→ H-6 登録する
 *
 * H-2 は、登録済みかどうかに関係なく、いつも成功を返す（11/29 チームの決定）。
 *   登録されていない・無効化された管理者には、何も送らない。
 * リンクが使えないときは 400。code は LINK_INVALID（無効）・LINK_USED（使用済み）・LINK_EXPIRED（期限切れ）（12/17。画面はリンクエラー G065 へ）。
 */
@Service
public class AdminAccountMailService {

    private static final Logger log = LoggerFactory.getLogger(AdminAccountMailService.class);

    public static final String PURPOSE_RESET = "ADMIN_PASSWORD_RESET";
    /** リンクの有効期限は全部30分（12/17 チームで決定） */
    public static final int RESET_MINUTES = 30;
    public static final int INVITE_MINUTES = 30;

    private final AdminRepository adminRepository;
    private final AdminInviteRepository inviteRepository;
    private final VerificationLinkService links;
    private final PasswordService passwordService;
    private final MailService mailService;
    private final String adminUrl;

    public AdminAccountMailService(AdminRepository adminRepository, AdminInviteRepository inviteRepository,
            VerificationLinkService links, PasswordService passwordService, MailService mailService,
            @Value("${app.frontend.admin-url}") String adminUrl) {
        this.adminRepository = adminRepository;
        this.inviteRepository = inviteRepository;
        this.links = links;
        this.passwordService = passwordService;
        this.mailService = mailService;
        this.adminUrl = adminUrl;
    }

    // ---------- パスワード再設定 ----------

    /** H-2 パスワード再設定のメール。形がおかしいときだけ 400 INVALID_INPUT */
    @Transactional
    public void sendResetMail(String rawEmail) {
        String email = VerificationLinkService.normalizeEmail(rawEmail);
        boolean active = adminRepository.findByEmail(email).map(Admin::isActive).orElse(false);
        // 登録されていない・無効化された（または送ったばかり）でも、同じ返事にする。理由はサーバーのログにだけ出す（確認用。12/17）
        if (!active) {
            log.info("管理者のパスワード再設定のメールは送りません（登録されていない・無効化された管理者: {}）", email);
            return;
        }
        if (links.sentRecently(email, PURPOSE_RESET)) {
            log.info("管理者のパスワード再設定のメールは送りません（{}秒以内に送ったばかり: {}）", VerificationLinkService.RESEND_WAIT_SECONDS, email);
            return;
        }
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(RESET_MINUTES);
        String token = links.issue(email, PURPOSE_RESET, expiresAt);
        mailService.sendLater(email, "【落とし物投稿システム】管理者パスワード再設定のご案内",
                "管理者アカウントのパスワードを再設定するには、次のリンクを開いてください。\n\n"
                        + VerificationLinkService.link(adminUrl, "/reset-password", token) + "\n\n"
                        + "有効期限: " + MailService.deadline(expiresAt) + " まで\n\n"
                        + "このメールに心当たりがない場合は、何もせずに削除してください。パスワードは変わりません。\n");
    }

    /** H-3 再設定のリンクを確かめる */
    @Transactional(readOnly = true)
    public void verifyReset(String token) {
        activeAdminOf(links.findValid(token, PURPOSE_RESET));
    }

    /** H-4 パスワードの再設定。パスワードがルールに合わない 400 INVALID_INPUT。使ったリンクは使用済みにする */
    @Transactional
    public void resetPassword(String token, String password) {
        EmailVerification v = links.findValidForUpdate(token, PURPOSE_RESET); // 鍵をかけて読む（二重押し対策。12/17）
        Admin admin = activeAdminOf(v);
        if (!passwordService.isValidNewPassword(password)) {
            throw VerificationLinkService.invalidPassword();
        }
        admin.setPasswordHash(passwordService.hash(password));
        adminRepository.save(admin);
        links.markUsed(v);
    }

    /** リンクのアドレスの管理者（有効なときだけ。メールのあとで無効化されていたら、リンクも使えない） */
    private Admin activeAdminOf(EmailVerification v) {
        return adminRepository.findByEmail(v.getEmail()).filter(Admin::isActive)
                .orElseThrow(VerificationLinkService::linkInvalid);
    }

    // ---------- 招待 ----------

    /**
     * L-1 管理者の招待（G055）。管理責任者（OWNER）だけ。
     * 管理責任者でない 403 FORBIDDEN ／ 形がおかしい 400 INVALID_INPUT ／ もう管理者として登録済み 409 ALREADY_REGISTERED ／
     * メールを送れなかった 500 MAIL_SEND_FAILED（そのときは招待の記録も残さない）。
     * 同じアドレスへの前の招待（まだ使われていないもの）は、期限切れにする（いちばん新しいリンクだけ使える）。
     * 戻り値: 招待のリンクの有効期限
     */
    @Transactional
    public LocalDateTime invite(Admin owner, String rawEmail) {
        if (!"OWNER".equals(owner.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "管理責任者だけが使えます。");
        }
        String email = VerificationLinkService.normalizeEmail(rawEmail);
        if (adminRepository.findByEmail(email).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_REGISTERED", "このメールアドレスは、もう管理者として登録されています。");
        }
        inviteRepository.findByEmailOrderBySentAtDesc(email).stream()
                .filter(old -> "PENDING".equals(old.getInviteStatus()))
                .forEach(old -> {
                    old.setInviteStatus("EXPIRED");
                    inviteRepository.save(old);
                });

        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(INVITE_MINUTES);
        String token = LinkTokens.newToken();
        AdminInvite invite = new AdminInvite();
        invite.setAdminId(owner.getAdminId());
        invite.setEmail(email);
        invite.setTokenHash(LinkTokens.hash(token));
        invite.setExpiresAt(expiresAt);
        inviteRepository.save(invite);

        try {
            // 招待はすぐに送る（送れなかったことを、管理責任者の画面に伝えるため）
            mailService.send(email, "【落とし物投稿システム】管理者アカウントへの招待",
                    "落とし物投稿システムの管理者として招待されました。\n"
                            + "次のリンクを開いて、氏名とパスワードを登録してください。\n\n"
                            + VerificationLinkService.link(adminUrl, "/signup", token) + "\n\n"
                            + "有効期限: " + MailService.deadline(expiresAt) + " まで\n\n"
                            + "このメールに心当たりがない場合は、何もせずに削除してください。\n");
        } catch (MailService.MailSendException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "MAIL_SEND_FAILED",
                    "招待メールを送れませんでした。時間をおいて、もう一度お試しください。");
        }
        return expiresAt;
    }

    /** H-5 招待のリンクを確かめる。戻り値: 招待されたメールアドレス */
    @Transactional(readOnly = true)
    public String verifyInvite(String token) {
        return findValidInvite(token, false).getEmail();
    }

    /**
     * H-6 招待からの新規登録。氏名 1〜50字 ／ パスワード（英字と数字を両方。8〜64字）。入力がおかしい 400 INVALID_INPUT。
     * role は ADMIN（一般の管理者）。招待は「登録済み（ACCEPTED）」にして、もう使えなくする。
     */
    @Transactional
    public void registerByInvite(String token, String adminName, String password) {
        AdminInvite invite = findValidInvite(token, true); // 鍵をかけて読む（二重押し対策。12/17）
        String name = adminName == null ? "" : adminName.strip();
        if (name.isEmpty() || name.length() > 50) {
            throw VerificationLinkService.invalid("氏名は1〜50文字で入力してください。");
        }
        if (!passwordService.isValidNewPassword(password)) {
            throw VerificationLinkService.invalidPassword();
        }
        Admin admin = new Admin();
        admin.setName(name);
        admin.setEmail(invite.getEmail());
        admin.setPasswordHash(passwordService.hash(password));
        admin.setRole("ADMIN");
        admin.setActive(true);
        adminRepository.save(admin);

        invite.setInviteStatus("ACCEPTED");
        invite.setAcceptedAt(LocalDateTime.now());
        inviteRepository.save(invite);
    }

    /**
     * 使える招待か。期限の判定はここ（サーバー）でする。だめなときは（どれも 400）:
     *   無い・招待し直して前の招待が EXPIRED になった・そのアドレスがもう管理者 → LINK_INVALID
     *   登録に使った（ACCEPTED。再利用できない）                                 → LINK_USED
     *   有効期限（招待した時から30分）を過ぎた                                   → LINK_EXPIRED
     * forUpdate = true: 招待の行に鍵をかけて読む（登録の実行で使う。二重押しでも1回だけ使われる。12/17）
     */
    private AdminInvite findValidInvite(String token, boolean forUpdate) {
        if (token == null || token.isBlank()) {
            throw VerificationLinkService.linkInvalid();
        }
        String hash = LinkTokens.hash(token);
        AdminInvite invite = (forUpdate ? inviteRepository.findByTokenHashForUpdate(hash) : inviteRepository.findByTokenHash(hash))
                .orElseThrow(VerificationLinkService::linkInvalid);
        if ("ACCEPTED".equals(invite.getInviteStatus())) {
            throw VerificationLinkService.linkUsed();
        }
        if (!"PENDING".equals(invite.getInviteStatus())
                || adminRepository.findByEmail(invite.getEmail()).isPresent()) {
            throw VerificationLinkService.linkInvalid();
        }
        if (!invite.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw VerificationLinkService.linkExpired();
        }
        return invite;
    }
}
