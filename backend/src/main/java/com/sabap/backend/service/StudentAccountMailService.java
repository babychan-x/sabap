package com.sabap.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sabap.backend.entity.EmailVerification;
import com.sabap.backend.entity.User;
import com.sabap.backend.repository.UserRepository;

/**
 * 学生の「メールで届くリンク」を使う処理（A-2〜A-7。12/17 作成）。
 *
 *   新規登録         A-2 メールを送る → A-3 リンクを確かめる（G004 を開いたとき）→ A-4 登録する
 *   パスワード再設定 A-5 メールを送る → A-6 リンクを確かめる（G009 を開いたとき）→ A-7 再設定する
 *
 * メールを送る API（A-2・A-5）は、登録済みかどうかに関係なく、いつも成功を返す（11/29 チームの決定。共通-22）。
 *   新規登録: すでに登録済みのアドレスには、何も送らない（【仮】）
 *   再設定  : 登録されていないアドレスには、何も送らない
 * リンクが使えないときは 400。code は LINK_INVALID（無効）・LINK_USED（使用済み）・LINK_EXPIRED（期限切れ）（12/17。画面はリンクエラー G039 へ）。
 */
@Service
public class StudentAccountMailService {

    private static final Logger log = LoggerFactory.getLogger(StudentAccountMailService.class);

    public static final String PURPOSE_REGISTER = "STUDENT_REGISTER";
    public static final String PURPOSE_RESET = "STUDENT_PASSWORD_RESET";
    /** リンクの有効期限は全部30分（12/17 チームで決定） */
    public static final int REGISTER_MINUTES = 30;
    public static final int RESET_MINUTES = 30;

    private final UserRepository userRepository;
    private final VerificationLinkService links;
    private final PasswordService passwordService;
    private final MailService mailService;
    private final String studentUrl;
    private final String mailDomain;

    public StudentAccountMailService(UserRepository userRepository, VerificationLinkService links,
            PasswordService passwordService, MailService mailService,
            @Value("${app.frontend.student-url}") String studentUrl,
            @Value("${app.student-mail-domain}") String mailDomain) {
        this.userRepository = userRepository;
        this.links = links;
        this.passwordService = passwordService;
        this.mailService = mailService;
        this.studentUrl = studentUrl;
        this.mailDomain = mailDomain.toLowerCase(Locale.ROOT);
    }

    /** A-2 新規登録のメール。形がおかしい 400 INVALID_INPUT ／ 大学のドメインでない 400 INVALID_DOMAIN */
    @Transactional
    public void sendRegisterMail(String rawEmail) {
        String email = VerificationLinkService.normalizeEmail(rawEmail);
        if (!email.endsWith("@" + mailDomain)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOMAIN", "大学のメールアドレスを入力してください。");
        }
        // 登録済み（または送ったばかり）でも、同じ返事にする。理由はサーバーのログにだけ出す（確認用。12/17）
        if (userRepository.findByEmail(email).isPresent()) {
            log.info("新規登録のメールは送りません（もう登録済み: {}）", email);
            return;
        }
        if (links.sentRecently(email, PURPOSE_REGISTER)) {
            log.info("新規登録のメールは送りません（{}秒以内に送ったばかり: {}）", VerificationLinkService.RESEND_WAIT_SECONDS, email);
            return;
        }
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(REGISTER_MINUTES);
        String token = links.issue(email, PURPOSE_REGISTER, expiresAt);
        mailService.sendLater(email, "【落とし物投稿システム】新規登録のご案内",
                "落とし物投稿システムへの登録を続けるには、次のリンクを開いてください。\n\n"
                        + VerificationLinkService.link(studentUrl, "/signup/form", token) + "\n\n"
                        + "有効期限: " + MailService.deadline(expiresAt) + " まで\n\n"
                        + "このメールに心当たりがない場合は、何もせずに削除してください。\n");
    }

    /** A-3 新規登録のリンクを確かめる。戻り値: 登録するメールアドレス */
    @Transactional(readOnly = true)
    public String verifyRegister(String token) {
        EmailVerification v = links.findValid(token, PURPOSE_REGISTER);
        if (userRepository.findByEmail(v.getEmail()).isPresent()) {
            throw VerificationLinkService.linkInvalid(); // そのあいだに登録が終わっている
        }
        return v.getEmail();
    }

    /**
     * A-4 新規登録。ニックネーム 1〜20字 ／ パスワード（英字と数字を両方。8〜64字）／ アイコン 1〜24。
     * 入力がおかしい 400 INVALID_INPUT。使ったリンクは使用済みにする（もう使えない）。
     * 【仮】登録したあとは、自動ではログインしない（G006 → ログイン画面）。
     */
    @Transactional
    public void register(String token, String nickname, String password, Integer icon) {
        EmailVerification v = links.findValidForUpdate(token, PURPOSE_REGISTER); // 鍵をかけて読む（二重押し対策。12/17）
        if (userRepository.findByEmail(v.getEmail()).isPresent()) {
            throw VerificationLinkService.linkInvalid();
        }
        String name = nickname == null ? "" : nickname.strip();
        if (name.isEmpty() || name.length() > 20) {
            throw VerificationLinkService.invalid("ニックネームは1〜20文字で入力してください。");
        }
        if (!passwordService.isValidNewPassword(password)) {
            throw VerificationLinkService.invalidPassword();
        }
        if (icon == null || icon < 1 || icon > 24) {
            throw VerificationLinkService.invalid("アイコンを選んでください。");
        }
        User user = new User();
        user.setEmail(v.getEmail());
        user.setNickname(name);
        user.setIconNumber(icon);
        user.setPasswordHash(passwordService.hash(password));
        user.setEmailVerified(true);
        userRepository.save(user);
        links.markUsed(v);
    }

    /** A-5 パスワード再設定のメール。形がおかしいときだけ 400 INVALID_INPUT。登録されていなければ何も送らない */
    @Transactional
    public void sendResetMail(String rawEmail) {
        String email = VerificationLinkService.normalizeEmail(rawEmail);
        if (userRepository.findByEmail(email).isEmpty()) {
            log.info("パスワード再設定のメールは送りません（登録されていない: {}）", email);
            return;
        }
        if (links.sentRecently(email, PURPOSE_RESET)) {
            log.info("パスワード再設定のメールは送りません（{}秒以内に送ったばかり: {}）", VerificationLinkService.RESEND_WAIT_SECONDS, email);
            return;
        }
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(RESET_MINUTES);
        String token = links.issue(email, PURPOSE_RESET, expiresAt);
        mailService.sendLater(email, "【落とし物投稿システム】パスワード再設定のご案内",
                "パスワードを再設定するには、次のリンクを開いてください。\n\n"
                        + VerificationLinkService.link(studentUrl, "/reset-password", token) + "\n\n"
                        + "有効期限: " + MailService.deadline(expiresAt) + " まで\n\n"
                        + "このメールに心当たりがない場合は、何もせずに削除してください。パスワードは変わりません。\n");
    }

    /** A-6 再設定のリンクを確かめる */
    @Transactional(readOnly = true)
    public void verifyReset(String token) {
        EmailVerification v = links.findValid(token, PURPOSE_RESET);
        userRepository.findByEmail(v.getEmail()).orElseThrow(VerificationLinkService::linkInvalid);
    }

    /** A-7 パスワードの再設定。パスワードがルールに合わない 400 INVALID_INPUT。使ったリンクは使用済みにする */
    @Transactional
    public void resetPassword(String token, String password) {
        EmailVerification v = links.findValidForUpdate(token, PURPOSE_RESET); // 鍵をかけて読む（二重押し対策。12/17）
        User user = userRepository.findByEmail(v.getEmail()).orElseThrow(VerificationLinkService::linkInvalid);
        if (!passwordService.isValidNewPassword(password)) {
            throw VerificationLinkService.invalidPassword();
        }
        user.setPasswordHash(passwordService.hash(password));
        userRepository.save(user);
        links.markUsed(v);
    }
}
