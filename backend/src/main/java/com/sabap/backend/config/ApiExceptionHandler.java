package com.sabap.backend.config;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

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
}
