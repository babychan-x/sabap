package com.sabap.backend.service;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sabap.backend.dto.ItemListResponse;
import com.sabap.backend.dto.MessageResponse;
import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.Handover;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.entity.Message;
import com.sabap.backend.entity.Notification;
import com.sabap.backend.entity.User;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.HandoverRepository;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.repository.MessageRepository;
import com.sabap.backend.repository.NotificationRepository;
import com.sabap.backend.repository.UserRepository;

/**
 * 学生の感謝メッセージの処理（中身）。D-1（一覧）・D-2（詳細）・既読・D-3（送信）。
 *
 * メッセージのつながり（messages には送り主・受け取り主の列が無いので、たどって求める）:
 *   messages.handover_id → handovers.application_id → applications
 *     送った人     = applications.user_id（落とし物を受け取った学生）
 *     受け取った人 = lost_item_posts.user_id（落とし物を投稿した学生。applications.post_id でたどる）
 *
 * 12/14 作成。
 */
@Service
public class StudentMessageService {

    public static final String BOX_RECEIVED = "received";
    public static final String BOX_SENT = "sent";

    /** D-3 の結果。コントローラーが、これを見て返事を決める */
    public enum SendResult { SENT, NOT_FOUND, NOT_HANDED_OVER, ALREADY_SENT }

    /** D-3 の結果と、送れたときのメッセージID */
    public record SendOutcome(SendResult result, Integer messageId) {
    }

    private final MessageRepository messageRepository;
    private final HandoverRepository handoverRepository;
    private final ApplicationRepository applicationRepository;
    private final LostItemPostRepository lostItemPostRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final PostViewService postViewService;

    public StudentMessageService(MessageRepository messageRepository, HandoverRepository handoverRepository,
            ApplicationRepository applicationRepository, LostItemPostRepository lostItemPostRepository,
            UserRepository userRepository, NotificationRepository notificationRepository,
            PostViewService postViewService) {
        this.messageRepository = messageRepository;
        this.handoverRepository = handoverRepository;
        this.applicationRepository = applicationRepository;
        this.lostItemPostRepository = lostItemPostRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
        this.postViewService = postViewService;
    }

    /**
     * D-1 メッセージ一覧（新着順）。
     * received: 自分の投稿に届いたメッセージ ／ sent: 自分が送ったメッセージ
     */
    public List<MessageResponse> list(Integer userId, String box) {
        List<Application> applications = BOX_RECEIVED.equals(box)
                ? applicationsToMyPosts(userId)
                : applicationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        if (applications.isEmpty()) {
            return List.of();
        }
        Map<Integer, Handover> handovers = handoverRepository.findByApplicationIdIn(
                applications.stream().map(Application::getApplicationId).toList()).stream()
                .collect(Collectors.toMap(Handover::getHandoverId, Function.identity()));
        if (handovers.isEmpty()) {
            return List.of();
        }
        List<Message> messages = messageRepository.findByHandoverIdInOrderBySentAtDesc(handovers.keySet());
        return toResponses(messages, handovers, applications, box, userId);
    }

    /** 自分の投稿への申請（受け取ったメッセージを探すため） */
    private List<Application> applicationsToMyPosts(Integer userId) {
        List<Integer> myPostIds = lostItemPostRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(LostItemPost::getPostId).toList();
        return myPostIds.isEmpty() ? List.of() : applicationRepository.findByPostIdIn(myPostIds);
    }

    /**
     * D-2 メッセージ詳細。自分が送った・受け取ったメッセージでなければ空。
     */
    public Optional<MessageResponse> detail(Integer userId, Integer messageId) {
        Optional<Chain> chain = findChain(messageId);
        if (chain.isEmpty()) {
            return Optional.empty();
        }
        Chain c = chain.get();
        String box = boxOf(c, userId);
        if (box == null) {
            return Optional.empty();
        }
        return Optional.of(toResponses(List.of(c.message()), Map.of(c.handover().getHandoverId(), c.handover()),
                List.of(c.application()), box, userId).get(0));
    }

    /**
     * メッセージを既読にする（G032 で受け取ったメッセージを開いたとき）。受け取った人だけができる。
     * @return 既読にできた（または、もう既読だった）なら true。自分が受け取ったメッセージでなければ false
     */
    @Transactional
    public boolean markRead(Integer userId, Integer messageId) {
        Optional<Chain> chain = findChain(messageId);
        if (chain.isEmpty() || !BOX_RECEIVED.equals(boxOf(chain.get(), userId))) {
            return false;
        }
        Message message = chain.get().message();
        if (!message.isRead()) {
            message.setRead(true);
            messageRepository.save(message);
        }
        return true;
    }

    /**
     * D-3 感謝メッセージの送信（G036 イベント2）。
     * 1) メッセージを保存する  2) 投稿に「送った」印（is_message_sent）を付ける  3) 投稿した学生に通知を作る
     * @Transactional: 3つのうちどれかが失敗したら、全部取り消す
     */
    @Transactional
    public SendOutcome send(Integer userId, Integer applicationId, String messageBody) {
        Optional<Application> application = applicationRepository.findById(applicationId)
                .filter(a -> userId.equals(a.getUserId()));
        if (application.isEmpty()) {
            return new SendOutcome(SendResult.NOT_FOUND, null);
        }
        Optional<LostItemPost> post = lostItemPostRepository.findById(application.get().getPostId());
        if (post.isEmpty()) {
            return new SendOutcome(SendResult.NOT_FOUND, null);
        }
        Optional<Handover> handover = handoverRepository.findByApplicationId(applicationId);
        if (handover.isEmpty() || handover.get().getHandedOverAt() == null) {
            return new SendOutcome(SendResult.NOT_HANDED_OVER, null);
        }
        // 管理者がメッセージを削除したあとも true のまま。送り直しを防ぐための印（12/07 の DB の変更）
        if (post.get().isMessageSent()) {
            return new SendOutcome(SendResult.ALREADY_SENT, null);
        }

        Message message = new Message();
        message.setHandoverId(handover.get().getHandoverId());
        message.setMessage(messageBody);
        messageRepository.save(message);

        post.get().setMessageSent(true);
        lostItemPostRepository.save(post.get());

        // 投稿した学生への通知（設計書 G036 イベント2）。種類・文は DB のお試しデータに合わせた（12/17。NotificationService）
        // 【仮】title・message の文は設計書に無い。学生用の通知画面（G012）は message をそのまま出す
        Notification notification = new Notification();
        notification.setUserId(post.get().getUserId());
        notification.setPostId(post.get().getPostId());
        notification.setApplicationId(applicationId);
        notification.setMessageId(message.getMessageId());
        notification.setNotificationType(NotificationService.MESSAGE_RECEIVED);
        notification.setTitle(NotificationService.MESSAGE_RECEIVED_TITLE);
        notification.setMessage(post.get().getItemName() + NotificationService.MESSAGE_RECEIVED_TAIL);
        notificationRepository.save(notification);

        return new SendOutcome(SendResult.SENT, message.getMessageId());
    }

    // ---------- ここから下は、中で使う道具 ----------

    /** メッセージから、受け渡し・申請・投稿までたどったもの */
    private record Chain(Message message, Handover handover, Application application, LostItemPost post) {
    }

    private Optional<Chain> findChain(Integer messageId) {
        Optional<Message> message = messageRepository.findById(messageId);
        if (message.isEmpty()) {
            return Optional.empty();
        }
        Optional<Handover> handover = handoverRepository.findById(message.get().getHandoverId());
        if (handover.isEmpty()) {
            return Optional.empty();
        }
        Optional<Application> application = applicationRepository.findById(handover.get().getApplicationId());
        if (application.isEmpty()) {
            return Optional.empty();
        }
        Optional<LostItemPost> post = lostItemPostRepository.findById(application.get().getPostId());
        return post.map(p -> new Chain(message.get(), handover.get(), application.get(), p));
    }

    /** ログイン中の学生から見て、送った側か受け取った側か。どちらでもなければ null */
    private static String boxOf(Chain c, Integer userId) {
        if (userId.equals(c.application().getUserId())) {
            return BOX_SENT;
        }
        if (userId.equals(c.post().getUserId())) {
            return BOX_RECEIVED;
        }
        return null;
    }

    /** メッセージを、画面に返す形にする。送り主と落とし物は、まとめて1回ずつ DB から取る */
    private List<MessageResponse> toResponses(List<Message> messages, Map<Integer, Handover> handoversById,
            Collection<Application> applications, String box, Integer userId) {
        Map<Integer, Application> applicationsById = applications.stream()
                .collect(Collectors.toMap(Application::getApplicationId, Function.identity(), (a, b) -> a));
        Map<Integer, User> senders = userRepository.findAllById(
                applications.stream().map(Application::getUserId).distinct().toList()).stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity()));
        // 発見場所の詳細は、投稿者本人（受け取ったメッセージ）のときだけ入れる（12/17。送った申請者には入れない）
        Map<Integer, ItemListResponse> posts = postViewService.itemsByIdForStudent(
                applications.stream().map(Application::getPostId).distinct().toList(), userId);

        return messages.stream().map(m -> {
            Application application = applicationsById.get(handoversById.get(m.getHandoverId()).getApplicationId());
            User sender = senders.get(application.getUserId());
            return new MessageResponse(
                    m.getMessageId(),
                    box,
                    sender == null ? "" : sender.getNickname(),
                    sender == null ? null : sender.getIconNumber(),
                    application.getPostId(),
                    m.getMessage(),
                    m.getSentAt(),
                    m.isRead(),
                    posts.get(application.getPostId()));
        }).toList();
    }
}
