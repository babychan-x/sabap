// G011 投稿一覧（ホーム）画面（studentHome）
// ※ 仮の画面。外部設計書 G011 の入出力項目・イベントに合わせて中身を作る。
// 主なAPI（仮）: B-1
// 12/1: 見た目を G027・G028 にそろえた（薄いグレーの背景＋白いカード）。ログイン画面と同じ、ゆっくり動く色の背景を敷いた。カテゴリーの絞り込み（イベント2）を効くようにした。
//       保管期限まで30日以内の落とし物に「処分まであと◯日」を出すようにした（設計書レビューの指摘）。

import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getItems } from '../../../api/items';
import { getNotifications } from '../../../api/notifications';
import { daysUntil, formatDateTime } from '../../../utils/date';
import { STORAGE_STATUS_LABELS } from '../../../utils/labels';
import ScreenLayout from '../../../components/ScreenLayout';
import SoftBackground from '../../../components/SoftBackground';
import { formatFoundLocation } from '../../../utils/postOptions';
import './StudentHome.css';

// 保管場所ステータス → バッジの色のクラス
const STATUS_TYPES = {
  NOT_ARRIVED: 'warn',
  ARRIVED: 'success',
  RETURNED: 'closed',
  DISPOSED: 'closed',
};

// 保管期限を強調する日数（期限まで30日以内。G017 と同じ）
const DEADLINE_WARNING_DAYS = 30;

// 処分期限の強調を出すか。まだ学内で保管中（未到着・到着済み）のものだけ。
// 戻り値: 期限まであと何日か（強調しないときは null）
function deadlineWarningDays(item) {
  if (item.itemStatus !== 'NOT_ARRIVED' && item.itemStatus !== 'ARRIVED') return null;
  const days = daysUntil(item.storageDeadline);
  if (days === null || days < 0 || days > DEADLINE_WARNING_DAYS) return null;
  return days;
}

// 写真がないときの、画像のアイコン（G027 と同じ形）
function NoImageIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  );
}

// カードの中の小さなアイコン（日時・場所・期限）
function ClockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9"></circle>
      <polyline points="12 7 12 12 15 14"></polyline>
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
      <circle cx="12" cy="10" r="2.5"></circle>
    </svg>
  );
}

export default function StudentHome() {
  const navigate = useNavigate();
  const location = useLocation();
  // ログイン画面（G001）から来たときだけ、画面が下からふわっと入ってくる動きをする（12/1 追加）。
  // 最初に開いたときの値を覚えておく（下で印を消しても、動きが途中で止まらないように）
  const [enterFromLogin] = useState(() => Boolean(location.state?.fromLogin));
  // 「ログインから来た」の印は、読んだらすぐ消す（他の画面から「戻る」でホームに来たとき、もう一度動かないように）
  useEffect(() => {
    if (location.state?.fromLogin) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);
  const [activeCategory, setActiveCategory] = useState('すべて');
  const [searchKeyword, setSearchKeyword] = useState('');

  // 落とし物の一覧（仮データは src/mock/items.js。G016・G017 と同じデータを使う。
  // 以前はこの画面の中に別の仮データがあり、詳細画面（G017）と ID がずれて、押したものと違う詳細が開いていた）
  const [items, setItems] = useState([]);
  useEffect(() => {
    let ignore = false;
    getItems()
      .then((list) => {
        if (!ignore) setItems(list);
      })
      .catch(() => {
        // 読み込み失敗時の表示は設計書に記載なし（仮。いまは何も表示しない）
      });
    return () => {
      ignore = true;
    };
  }, []);

  // ベルの数字 = まだ読んでいない通知の数（12/1。前は「3」と固定で書いていたので、通知を読んでも減らなかった）。
  // ホームを開くたびに読み込み直すので、通知画面（G012）で既読にした分は、戻ってきたときに減る
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    let ignore = false;
    getNotifications()
      .then((list) => {
        if (!ignore) setUnreadCount(list.filter((n) => !n.isRead).length);
      })
      .catch(() => {
        // 読めなくても、ホームは使えるので、数字を出さないだけにする（仮）
      });
    return () => {
      ignore = true;
    };
  }, []);

  const categories = ['すべて', 'かばん・小物入れ', '衣類', '装飾品', '文具・書籍','電子機器','生活用品','貴重品','その他'];

  // ヘッダー（ホームだけ形が違う: TDU のマーク＋システム名＋通知のベル）。ScreenLayout の header に渡して、上に固定する
  const homeHeader = (
    <header className="home-header">
      <div className="home-title-wrapper">
        <span className="home-title-badge">TDU</span>
        <h1 className="home-app-title">落とし物投稿システム</h1>
      </div>
      <button
        className="home-notification-btn"
        onClick={() => navigate('/notifications')}
        aria-label={unreadCount > 0 ? `通知（未読${unreadCount}件）` : '通知'}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
        {/* 未読があるときだけ、数字を出す（10件以上は「9+」） */}
        {unreadCount > 0 && (
          <span className="home-notification-badge" aria-hidden="true">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </header>
  );

  // イベント2: カテゴリーで絞り込む（「すべて」なら全部）。並び順は API が返した順（新着順の想定）のまま
  const visibleItems =
    activeCategory === 'すべて' ? items : items.filter((item) => item.itemCategory === activeCategory);

  return (
    <ScreenLayout
      className={`home-layout ${enterFromLogin ? 'home-enter' : ''}`}
      background="gray"
      // 背景のやわらかい色の丸（ログイン画面と同じ雰囲気。12/1）
      overlay={<SoftBackground light />}
      header={homeHeader}
      bottomNav="home"
      subHeader={
        // 検索バーとカテゴリは、ヘッダーの下に固定する（落とし物リストだけがスクロールする）
        <div className="home-toolbar">
          {/* 検索バー（イベント7: Enter で G016 へ） */}
          <div className="home-search-bar">
            <svg className="home-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="search"
              enterKeyHint="search"
              maxLength={50}
              aria-label="キーワード検索"
              placeholder="キーワードで検索(例:財布、黒、図書館)"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  navigate(`/search?keyword=${encodeURIComponent(searchKeyword)}`);
                }
              }}
            />
          </div>

          {/* カテゴリ選択（12/1: プルダウンから、横にスクロールできる丸いボタンの列に変えた。選んだものが青になる） */}
          <div className="home-category-chips" role="group" aria-label="カテゴリー">
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                className={`home-category-chip ${activeCategory === cat ? 'active' : ''}`}
                aria-pressed={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      }
    >
      {/* 落とし物リスト */}
      <div className="home-item-list">
        {visibleItems.map((item) => {
          const warnDays = deadlineWarningDays(item);
          return (
            // イベント3: 落とし物詳細を開く → G017
            <button
              type="button"
              key={item.postId}
              className="home-item-card"
              onClick={() => navigate(`/items/${item.postId}`)}
            >
              {/* 写真がないときは、灰色の枠に画像のアイコンを出す */}
              {item.postImageUrls[0] ? (
                <img src={item.postImageUrls[0]} alt="" className="home-item-img" />
              ) : (
                <div className="home-item-img home-item-img-empty" aria-hidden="true">
                  <NoImageIcon />
                </div>
              )}

              <div className="home-item-info">
                <h2 className="home-item-name">{item.itemName}</h2>
                {/* 日時と場所を1行にまとめる（12/1: カードを薄くするため） */}
                <p className="home-item-meta">
                  <span className="home-item-meta-part">
                    <ClockIcon />
                    {formatDateTime(item.foundAt)}
                  </span>
                  <span className="home-item-meta-part home-item-meta-place">
                    <PinIcon />
                    <span>{formatFoundLocation(item)}</span>
                  </span>
                </p>
                <div className="home-item-badges">
                  <span className={`home-status-badge ${STATUS_TYPES[item.itemStatus]}`}>
                    {STORAGE_STATUS_LABELS[item.itemStatus]}
                  </span>
                  {/* 保管期限まで30日以内のときだけ、赤で強調する */}
                  {warnDays !== null && (
                    <span className="home-deadline-badge">
                      <ClockIcon />
                      {warnDays === 0 ? '今日で処分' : `処分まであと${warnDays}日`}
                    </span>
                  )}
                </div>
              </div>

              <svg className="home-item-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          );
        })}

        {/* 絞り込んだ結果が0件のとき（文言は設計書に記載なし。仮） */}
        {items.length > 0 && visibleItems.length === 0 && (
          <div className="home-empty">
            <div className="home-empty-icon">
              <NoImageIcon />
            </div>
            <p className="home-empty-title">このカテゴリーの落とし物はありません</p>
            <p className="home-empty-text">ほかのカテゴリーを選んでみてください</p>
          </div>
        )}
      </div>
    </ScreenLayout>
  );
}
