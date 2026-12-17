package com.sabap.backend.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.annotation.PreDestroy;
import jakarta.mail.internet.MimeMessage;

/**
 * メールを送る係（12/17 作成。Gmail の SMTP。設定は application.properties の spring.mail.*）。
 *
 * MAIL_USERNAME が空のとき（Gmail を設定していないパソコン）は、送らずに、内容をログ（コンソール）に出す。
 * 開発中は、ログに出たリンクをブラウザで開けば、メールが無くても続きを試せる。
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);
    private static final DateTimeFormatter DEADLINE = DateTimeFormatter.ofPattern("yyyy/MM/dd HH:mm");
    /**
     * メールの送り主の名前（受け取った人のメールソフトに出る）。
     * application.properties に日本語で書くと文字化けするので、ここに書く（12/17）
     */
    private static final String DEFAULT_FROM_NAME = "落とし物投稿システム";

    private final JavaMailSender mailSender;
    private final String username;
    private final String fromName;
    /** あとで送るための係（1つずつ順番に送る） */
    private final ExecutorService background = Executors.newSingleThreadExecutor();

    public MailService(JavaMailSender mailSender, @Value("${spring.mail.username:}") String username,
            @Value("${app.mail.from-name:}") String fromName) {
        this.mailSender = mailSender;
        this.username = username;
        this.fromName = fromName == null || fromName.isBlank() ? DEFAULT_FROM_NAME : fromName;
    }

    /**
     * すぐに送る。送れなかったら MailSendException（呼んだ側で 500 などにする）。
     */
    public void send(String to, String subject, String body) {
        if (username.isBlank()) {
            log.info("【メール（送信の代わりにログに出す）】宛先: {}\n件名: {}\n{}", to, subject, body);
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(username, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(body, false);
            mailSender.send(message);
            log.info("メールを送りました（宛先: {}、件名: {}）", to, subject); // 確認しやすいように（12/17）
        } catch (Exception e) {
            throw new MailSendException(e);
        }
    }

    /**
     * 裏で（あとで）送る。API はメールの送信を待たずに返事をする。送れなかったらログに残すだけ。
     * 新規登録・パスワード再設定で使う: 登録済みのときだけ送る処理が遅いと、返事の速さで「登録済みか」が分かってしまうため
     * （登録状況を他人が調べられないようにする。11/29 チームの決定）。
     */
    public void sendLater(String to, String subject, String body) {
        background.submit(() -> {
            try {
                send(to, subject, body);
            } catch (RuntimeException e) {
                log.error("メールを送れませんでした（宛先: {}）", to, e);
            }
        });
    }

    /** メールの本文に書く「〇〇まで」の日時 */
    public static String deadline(LocalDateTime expiresAt) {
        return expiresAt.format(DEADLINE);
    }

    @PreDestroy
    void shutdown() {
        background.shutdown();
    }

    /** メールを送れなかった */
    public static class MailSendException extends RuntimeException {
        public MailSendException(Throwable cause) {
            super("メールを送れませんでした", cause);
        }
    }
}
