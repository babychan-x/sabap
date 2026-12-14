package com.sabap.backend.dto;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/**
 * エラーのときに返す JSON の形（12/14 チームで決定: { code, message } と、正しい HTTP ステータス）。
 * 例: { "code": "LOGIN_FAILED", "message": "メールアドレスまたはパスワードが違います。" }
 *
 * code    : フロントが見る値。フロントの api/client.js が Error('LOGIN_FAILED') の形にする
 * message : 人が読むための説明（画面に出す文言は、フロントが code を見て決める）
 */
public record ErrorResponse(String code, String message) {

    /** 返事をまとめて作る。例: return ErrorResponse.of(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", "…"); */
    public static ResponseEntity<ErrorResponse> of(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(new ErrorResponse(code, message));
    }

    /** ログインしていないとき（401 NOT_LOGGED_IN。code の名前は仮）。ログインが必要な API で共通に使う */
    public static ResponseEntity<ErrorResponse> notLoggedIn() {
        return of(HttpStatus.UNAUTHORIZED, "NOT_LOGGED_IN", "ログインしてください。");
    }
}
