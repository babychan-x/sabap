package com.sabap.backend.config;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import com.sabap.backend.dto.ErrorResponse;
import com.sabap.backend.service.ApiException;

/**
 * どの controller で ApiException が投げられても、ここで受け取って、
 * チームで決めたエラーの形 { code, message } ＋ 正しい HTTP ステータス にして返す。
 *
 * 12/14 作成。
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> handle(ApiException e) {
        return ErrorResponse.of(e.getStatus(), e.getCode(), e.getMessage());
    }

    /**
     * 写真が大きすぎる（application.properties の spring.servlet.multipart の上限を超えた）とき。12/17 追加。
     */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleTooLarge(MaxUploadSizeExceededException e) {
        return ErrorResponse.of(HttpStatus.BAD_REQUEST, "IMAGE_TOO_LARGE",
                "写真が大きすぎます（1枚 10MB まで、合わせて 40MB まで）。");
    }
}
