package com.sabap.backend.dto;

/**
 * D-3 感謝メッセージの送信で、フロントから届く JSON。フロントの api/messages.js の sendMessage が { messageBody } を送る。
 */
public record MessageSendRequest(String messageBody) {
}
