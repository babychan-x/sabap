// G012 通知画面（studentNotification）
// 主なAPI（仮）: C-1 通知一覧（getNotifications）・C-2 既読にする（markNotificationRead）。api/notifications.js
// 置き場所: src/features/notification/pages/StudentNotification.jsx（App.jsx: /notifications）
// 11/28: 画面の中の仮データをやめて、api/notifications.js から取る形にした（仮データは mock/notifications.js）

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './StudentNotification.css';
import ScreenLayout from '../../../components/ScreenLayout';
import { EnvelopeIllust } from '../../../components/AuthIllust';
import { getNotifications, markNotificationRead } from '../../../api/notifications';
import { formatDateTime } from '../../../utils/date';

// ---------------------------------------------------------------
// 遷移先のパス（App.jsx のルーティングと同じ）
// ※ G015（申請結果詳細）は、12/4 に G017 と別の画面にした（第3版。/mypage/applications/:id/result）。申請の ID で開く。
// ---------------------------------------------------------------
const ROUTES = {
  home: '/home', // G011 投稿一覧
  post: '/post', // G021 落とし物投稿
  mypage: '/mypage', // G024 マイページ
  itemDetail: (postId) => `/items/${postId}`, // G017 落とし物詳細
  // G015 申請結果詳細。申請の ID が無い通知（仮データの不足など）は、G017 を開く（仮）
  applyResultDetail: (n) => (n.applicationId ? `/mypage/applications/${n.applicationId}/result` : `/items/${n.postId}`),
  approvalDetail: (applicationId) => `/applications/${applicationId}/approval`, // G014 承認詳細
  handedOverDetail: (applicationId) => `/mypage/applications/${applicationId}/handed-over`, // G034 受け渡し済み詳細
  message: (messageId) => `/messages/${messageId}`, // G013 メッセージ画面
};

// ---------------------------------------------------------------
// 通知の種類ごとの設定
//   icon : 'item' = 落とし物の写真 / 'envelope' = 封筒アイコン（メッセージ系）
//   text : 『落とし物名』のあとに続く通知文（DB の message が無いときだけ使う。12/17）
//   to   : 押したときの遷移先（外部設計書 G012 イベント2の表どおり）。通知 n を受け取る
// 通知に持たせるID：postId（落とし物）/ applicationId（申請）/ messageId（メッセージ）（mock/notifications.js）
// ※ 画像にある文言以外（承認取消・期限切れ・解除・保管場所更新・処分済み）は仮の文言。
// ※ 「受け渡し完了」の遷移先 G034 は、外部設計書のイベント表に記載がないため要確認。
// ---------------------------------------------------------------
// 12/17: 上の一覧に無い種類の通知（DB に手で入れたお試しデータなど）でも、画面が止まらないようにするための設定（仮）。
//   『落とし物名』のあとに一般的な文を出し、押したら落とし物の詳細（G017）を開く
const UNKNOWN_TYPE = {
  icon: 'item',
  text: 'についてのお知らせがあります。',
  to: (n) => ROUTES.itemDetail(n.postId), // G017
};

// 12/17: 前に使っていた種類の名前（ローカルで試したときに DB に入った通知など）→ いまの名前
const OLD_TYPE_NAMES = {
  APPLY_APPROVED: 'APPLICATION_RESULT',
  APPLY_REJECTED: 'APPLICATION_RESULT',
  APPROVAL_EXPIRED: 'APPLICATION_EXPIRED',
  THANKS_RECEIVED: 'MESSAGE_RECEIVED',
};

// 通知の種類の設定を探す。一覧に無い種類なら UNKNOWN_TYPE
function typeConfigOf(notification) {
  const type = OLD_TYPE_NAMES[notification.notificationType] ?? notification.notificationType;
  return NOTIFICATION_TYPES[type] ?? UNKNOWN_TYPE;
}

// 画面に出す通知文。
// 12/17: DB に入っている文（notifications.message。例「青い傘の受け取り申請が承認されました。」）をそのまま出す。
//   message が無いとき（非表示にされた投稿はサーバーが null にする・仮データ）は、『落とし物名』＋種類ごとの文
function notificationTextOf(n, itemName, config) {
  if (n.message) return n.message;
  const text = typeof config.text === 'function' ? config.text(n) : config.text;
  return `『${itemName}』${text}`;
}

// 12/17: 種類の名前は、VPS の DB のお試しデータ（APPLICATION_RESULT・APPLICATION_EXPIRED・MESSAGE_RECEIVED）に合わせた。
//   それ以外の種類は DB にまだ例が無いので、前からの名前のまま（仮。バックエンドの NotificationService と同じ）
const NOTIFICATION_TYPES = {
  // 申請の結果（承認・却下のどちらも。title で見分ける）
  APPLICATION_RESULT: {
    icon: 'item',
    text: (n) => (n.title?.includes('却下') ? 'の受け取り申請が却下されました。' : 'の受け取り申請が承認されました。'),
    to: (n) => ROUTES.approvalDetail(n.applicationId), // G014
  },
  APPROVAL_CANCELLED: {
    icon: 'item',
    text: 'の受け取り承認が取り消されました。',
    to: ROUTES.applyResultDetail, // G015
  },
  // 受け取り期限が過ぎた
  APPLICATION_EXPIRED: {
    icon: 'item',
    text: 'の受け取り期限が過ぎました。',
    to: ROUTES.applyResultDetail, // G015
  },
  HANDOVER_CANCELLED: {
    icon: 'item',
    text: 'の受け渡しが解除されました。',
    to: ROUTES.applyResultDetail, // G015
  },
  STATUS_UPDATED: {
    icon: 'item',
    text: 'の保管場所が更新されました。',
    to: (n) => ROUTES.itemDetail(n.postId), // G017
  },
  DISPOSED: {
    icon: 'item',
    text: 'が処分済みになりました。',
    to: (n) => ROUTES.itemDetail(n.postId), // G017
  },
  HANDOVER_COMPLETED: {
    icon: 'envelope',
    text: 'の受け渡しが完了しました。感謝メッセージを送信しましょう。',
    to: (n) => ROUTES.handedOverDetail(n.applicationId), // G034
    // 通知から来たことを G034 → G035 に伝える（戻るボタンで通知に戻れるようにする。12/1）
    fromNotifications: true,
  },
  // 自分の投稿に感謝メッセージが届いた
  MESSAGE_RECEIVED: {
    icon: 'envelope',
    text: 'の感謝メッセージが届きました。',
    to: (n) => ROUTES.message(n.messageId), // G013
  },
};


// 写真がない落とし物のときに出す、画像アイコン（G027 の Thumbnail と同じ形）
function NoImageIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  );
}

export default function StudentNotification() {
  const navigate = useNavigate();

  // 通知の一覧（C-1。新着順）。loading = 読み込み中、error = 読み込めなかったときの文
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false; // 画面を離れたあとに届いた結果は使わない
    getNotifications()
      .then((list) => {
        if (!ignore) setNotifications(list);
      })
      .catch(() => {
        if (!ignore) setError('読み込めませんでした。時間をおいて、もう一度お試しください。');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // イベント2: 通知を選択したとき：既読にして（NEWマークを消して）、種類に応じた画面へ遷移する
  const handleSelect = (notification) => {
    if (!notification.isRead) {
      // 既読にする（C-2）。失敗しても、画面の移動は止めない（仮）
      markNotificationRead(notification.notificationId).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === notification.notificationId ? { ...n, isRead: true } : n))
      );
    }
    const config = typeConfigOf(notification);
    navigate(config.to(notification), config.fromNotifications ? { state: { from: 'notifications' } } : undefined);
  };

  return (
    <ScreenLayout softBackground
      title="通知"
      onBack={() => navigate(ROUTES.home)} // イベント1: 戻る → G011
      bottomNav="home"
    >
      {/* 通知リスト */}
      <div className="notification-list">
        {loading && <p className="notification-empty">読み込み中…</p>}

        {!loading && error && (
          <p className="notification-empty error" role="alert">{error}</p>
        )}

        {!loading && !error && notifications.length === 0 && (
          <p className="notification-empty">通知はありません</p>
        )}

        {!loading && !error && notifications.map((n) => {
          const config = typeConfigOf(n);
          // 管理者に非表示にされた投稿は、投稿内容（写真・落とし物名）の代わりに、非表示にされている旨を出す（12/02）
          //   要件定義書 第4.0版「通知画面…において、対象の投稿が非表示状態である場合、投稿内容に代えて非表示である旨を表示する」。
          //   外部設計書も、12/02 に要件定義書に合わせて直された（前は「落とし物名」だけを代える書き方だった）。
          //   写真の代わりに、灰色の枠に画像アイコンを出す
          const hidden = Boolean(n.post?.isHidden);
          const itemName = hidden ? '管理者によって非表示にされた投稿' : n.post?.itemName ?? '';
          const imageUrl = hidden ? null : n.post?.postImageUrls?.[0];
          return (
            <div
              key={n.notificationId}
              // 未読の通知は、行をうすい青にして、右端に青い丸を付ける（12/1。前は写真の左上に「NEW」の帯）
              className={`notification-item ${n.isRead ? '' : 'unread'}`}
              role="button"
              tabIndex={0}
              onClick={() => handleSelect(n)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSelect(n);
              }}
            >
              {/* 落とし物の写真 または 封筒アイコン（写真がない落とし物は、画像アイコン） */}
              <div className={`notification-img-wrapper ${config.icon === 'envelope' ? 'envelope' : ''}`}>
                {config.icon === 'envelope' ? (
                  // 封筒の絵（新規登録などと同じ青い封筒。12/1。前は灰色の封筒）
                  <EnvelopeIllust />
                ) : imageUrl ? (
                  <img src={imageUrl} alt={itemName} className="notification-img" />
                ) : (
                  <NoImageIcon />
                )}
              </div>

              <div className="notification-info">
                <p className="notification-text">
                  {notificationTextOf(n, itemName, config)}
                </p>
                <p className="notification-date">{formatDateTime(n.createdAt)}</p>
              </div>

              {/* 未読の印（青い丸）。読み上げでは「未読」と読む */}
              {!n.isRead && (
                <span className="notification-unread-dot">
                  <span className="notification-sr-only">未読</span>
                </span>
              )}
            </div>
          );
        })}
      </div>

    </ScreenLayout>
  );
}
