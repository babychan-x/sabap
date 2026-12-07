
BEGIN;

-- 更新中のデータ追加を防止
LOCK TABLE public.lost_item_posts,
           public.applications,
           public.messages,
           public.notifications,
           public.email_verifications
IN ACCESS EXCLUSIVE MODE;

-- データが存在する場合は更新を中止
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.lost_item_posts)
       OR EXISTS (SELECT 1 FROM public.applications)
       OR EXISTS (SELECT 1 FROM public.messages)
       OR EXISTS (SELECT 1 FROM public.notifications)
       OR EXISTS (SELECT 1 FROM public.email_verifications)
    THEN
        RAISE EXCEPTION 'Migration aborted: tables are not empty.';
    END IF;
END $$;


-- 1. 落とし物投稿テーブル
ALTER TABLE public.lost_item_posts
    DROP COLUMN location,
    DROP COLUMN storage_location,
    ADD COLUMN building varchar(20) NOT NULL,
    ADD COLUMN floor varchar(20) NOT NULL,
    ADD COLUMN location_detail varchar(200),
    ADD COLUMN is_message_sent boolean DEFAULT false NOT NULL;


-- 2. 申請テーブル
ALTER TABLE public.applications
    DROP COLUMN reason,
    ADD COLUMN lost_detail varchar(200) NOT NULL,
    ADD COLUMN item_features varchar(400) NOT NULL;

ALTER TABLE public.applications
    DROP CONSTRAINT application_status_check;

ALTER TABLE public.applications
    ADD CONSTRAINT application_status_check
    CHECK (application_status IN (
        'PENDING', 'APPROVED', 'REJECTED', 'EXPIRED'
    ));


-- 3. メッセージテーブル
ALTER TABLE public.messages
    DROP COLUMN is_visible;


-- 4. 通知テーブル
ALTER TABLE public.notifications
    ADD COLUMN post_id integer NOT NULL,
    ADD COLUMN application_id integer,
    ADD COLUMN message_id integer;

ALTER TABLE public.notifications
    ADD CONSTRAINT fk_notification_post
    FOREIGN KEY (post_id)
    REFERENCES public.lost_item_posts(post_id)
    ON DELETE CASCADE;

ALTER TABLE public.notifications
    ADD CONSTRAINT fk_notification_application
    FOREIGN KEY (application_id)
    REFERENCES public.applications(application_id)
    ON DELETE CASCADE;

ALTER TABLE public.notifications
    ADD CONSTRAINT fk_notification_message
    FOREIGN KEY (message_id)
    REFERENCES public.messages(message_id)
    ON DELETE CASCADE;


-- 5. メール認証テーブル
ALTER TABLE public.email_verifications
    ADD COLUMN purpose varchar(30) NOT NULL;

ALTER TABLE public.email_verifications
    ADD CONSTRAINT verification_purpose_check
    CHECK (purpose IN (
        'STUDENT_REGISTER',
        'STUDENT_PASSWORD_RESET',
        'ADMIN_PASSWORD_RESET'
    ));


-- 6. 外部キー制約の変更
ALTER TABLE public.applications
    DROP CONSTRAINT fk_application_post;

ALTER TABLE public.applications
    ADD CONSTRAINT fk_application_post
    FOREIGN KEY (post_id)
    REFERENCES public.lost_item_posts(post_id)
    ON DELETE CASCADE;

ALTER TABLE public.handovers
    DROP CONSTRAINT fk_handover_application;

ALTER TABLE public.handovers
    ADD CONSTRAINT fk_handover_application
    FOREIGN KEY (application_id)
    REFERENCES public.applications(application_id)
    ON DELETE CASCADE;

ALTER TABLE public.messages
    DROP CONSTRAINT fk_message_handover;

ALTER TABLE public.messages
    ADD CONSTRAINT fk_message_handover
    FOREIGN KEY (handover_id)
    REFERENCES public.handovers(handover_id)
    ON DELETE CASCADE;

COMMIT;
