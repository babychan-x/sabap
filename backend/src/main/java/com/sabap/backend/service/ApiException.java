package com.sabap.backend.service;

import org.springframework.http.HttpStatus;

/**
 * 「この操作はできません」を、service から controller の外まで伝えるための例外。
 * 投げると、config/ApiExceptionHandler が { code, message } と HTTP ステータスに変えて、フロントに返す。
 * service の中で投げると、@Transactional により、それまでの DB の書き込みも全部取り消される。
 *
 * 例: throw new ApiException(HttpStatus.CONFLICT, "APPLICATION_NOT_PENDING", "承認待ちの申請ではありません。");
 *
 * 12/14 作成（管理者用のデータを変える API から使い始めた）。
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    /** よく使う 404 NOT_FOUND */
    public static ApiException notFound(String what) {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", what + "が見つかりません。");
    }
}
