import './StudentMessageDetail.css'

// G013 メッセージ詳細画面（studentMessageDetail）
// ※ 仮の画面。外部設計書 G013 の入出力項目・イベントに合わせて中身を作る。
// 主なAPI（仮）: D-2 メッセージ詳細（api/messages.js の getMessage。仮データは mock/messages.js と mock/myPosts.js）

// G013 メッセージ画面（studentMessageDetail）
// ※ 仮の画面。外部設計書 G013 の入出力項目・イベントに合わせて中身を作る。
// 置き場所: src/features/message/pages/StudentMessageDetail.jsx（App.jsx: /messages/:id）

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getMessage } from '../../../api/messages';
import { formatDateTime } from '../../../utils/date';
import './StudentMessageDetail.css';
import ScreenLayout from '../../../components/ScreenLayout';
import UserAvatar from '../../../components/UserAvatar';
import { formatFoundLocation } from '../../../utils/postOptions';

// 写真がないとき／読み込めないときの表示
function ImagePlaceholder() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  );
}

export default function StudentMessageDetail() {
  const navigate = useNavigate();
  const { id } = useParams(); // /messages/:id のメッセージID
  const [imageFailed, setImageFailed] = useState(false);

  // 取得したメッセージ（どの ID の結果かも一緒に持つ。ID が変わったら「読み込み中」に戻る）
  //   message: senderNickname・messageBody・sentAt など。message.post: 対象の落とし物（itemName など）
  //   項目名と DB の列の対応は mock/messages.js・mock/myPosts.js の先頭に書いてある
  // ※ 前は、仮データに無い ID のときに 201 の内容を出していた。いまは「見つかりません」を出す
  const [result, setResult] = useState(null); // { messageId, message, error }

  // 画面を開いたとき（ID が変わったとき）に、メッセージを取得する
  useEffect(() => {
    let ignore = false; // 画面を離れたあとに届いた結果は使わない
    getMessage(id)
      .then((message) => {
        if (!ignore) setResult({ messageId: id, message, error: '' });
      })
      .catch((err) => {
        // 文言は設計書に記載なし（仮）
        const error = err.message === 'NOT_FOUND'
          ? 'メッセージが見つかりませんでした'
          : '読み込めませんでした。時間をおいて、もう一度お試しください。';
        if (!ignore) setResult({ messageId: id, message: null, error });
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const loading = result?.messageId !== id;
  const message = loading ? null : result.message;
  const item = message?.post; // 対象の落とし物

  return (
    <ScreenLayout softBackground
      title="感謝メッセージ詳細"
      onBack={() => navigate(-1)}
      bottomNav="mypage"
      background="gray"
    >
      {/* 本文エリア */}
      <div className="message-detail-content">
        {/* 読み込み中・見つからないときは、文言だけを表示する（文言は仮） */}
        {!message && (
          <p className="message-detail-empty" role={loading ? undefined : 'alert'}>
            {loading ? '読み込み中…' : result.error}
          </p>
        )}

        {message && (
          <>
            {/* 感謝メッセージ */}
            <section className="message-detail-card">
              <div className="message-detail-sender">
                {/* 送った人のアイコン（新規登録で選んだ人型。全画面で「まる」にそろえた。12/1） */}
                <UserAvatar iconNumber={message.senderIconNumber} size={52} className="message-detail-avatar" />
                <div className="message-detail-sender-info">
                  <p className="message-detail-sender-name">{message.senderNickname}</p>
                  <p className="message-detail-sent-at">{formatDateTime(message.sentAt)}</p>
                </div>
              </div>
              <p className="message-detail-body">{message.messageBody}</p>
            </section>

            {/* 対象の落とし物 */}
            {item && (
              <>
                <h2 className="message-detail-section-title">落とし物詳細</h2>
                <section className="message-detail-card message-detail-item-card">
                  <div className="message-detail-item-img-wrapper">
                    {item.postImageUrls[0] && !imageFailed ? (
                      <img
                        src={item.postImageUrls[0]}
                        alt={item.itemName}
                        className="message-detail-item-img"
                        onError={() => setImageFailed(true)}
                      />
                    ) : (
                      <ImagePlaceholder />
                    )}
                  </div>
                  <div className="message-detail-item-info">
                    <h3 className="message-detail-item-name">{item.itemName}</h3>
                    <dl className="message-detail-item-list">
                      <div className="message-detail-item-row">
                        <dt>発見場所</dt>
                        <dd>{formatFoundLocation(item)}</dd>
                      </div>
                      <div className="message-detail-item-row">
                        <dt>発見日時</dt>
                        <dd>{formatDateTime(item.foundAt)}</dd>
                      </div>
                      <div className="message-detail-item-row">
                        <dt>特徴</dt>
                        <dd>{item.itemDescription || '特になし'}</dd>
                      </div>
                    </dl>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </div>

    </ScreenLayout>
  );
}
