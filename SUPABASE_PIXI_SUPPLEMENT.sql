-- ================================================================
-- PIXI SOVEREIGN KNOWLEDGE LAYER — MINIMAL SUPPLEMENT
-- Run AFTER your existing PHASE3 + PHASE9 schemas.
-- Only 2 new tables. Everything else reuses existing tables.
-- ================================================================
-- 
-- TABLES ALREADY IN YOUR DB (used but NOT recreated here):
--   public.curiosity_runs   → PIXI knowledge storage (topic=domain, insight=content)
--   public.notifications    → proactive alerts/news (Phase 9)
--   public.gpu_job_queue    → media generation jobs (Phase 3)
--   public.Pixi_settings    → user preferences (Phase 9)
--   public.user_profiles    → user identity (Phase 9 references it)
--
-- NEW TABLES ADDED BELOW (2 only):
-- ================================================================

-- 1. Conversation memory (chat history across sessions, linked to user_tag)
create table if not exists public.conversation_memory (
  id            uuid primary key default gen_random_uuid(),
  session_id    text not null,
  user_tag      text not null default 'paras',
  role          text not null check (role in ('user', 'assistant', 'system')),
  content       text not null,
  emotion       text,
  intent        text,
  created_at    timestamptz not null default now()
);

create index if not exists idx_conversation_memory_session
  on public.conversation_memory (session_id, created_at desc);

create index if not exists idx_conversation_memory_user
  on public.conversation_memory (user_tag, created_at desc);

-- 2. Market snapshots (trading signal history — RSI, MACD, regime per symbol)
create table if not exists public.market_snapshots (
  id          uuid primary key default gen_random_uuid(),
  symbol      text not null,
  timeframe   text not null default '3m',
  price       float,
  rsi         float,
  macd_line   float,
  signal_line float,
  volume      float,
  sentiment   float,   -- -1.0 (bearish) to +1.0 (bullish)
  regime      text,    -- 'BULL' | 'BEAR' | 'SIDEWAYS'
  signal      text,    -- 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL'
  snapshot_at timestamptz not null default now()
);

create index if not exists idx_market_snapshots_symbol
  on public.market_snapshots (symbol, snapshot_at desc);

-- ================================================================
-- HOW PIXI SOVEREIGN USES YOUR EXISTING TABLES:
--
-- curiosity_runs (Phase 9):
--   INSERT: user_tag='pixi', topic='market:BTC,RSI', insight='content...', 
--           source_url=<url or null>, delivered=false
--   SELECT: user_tag='pixi', textSearch on insight column
--
-- notifications (Phase 9):
--   INSERT: user_tag='paras', app_name='PIXI_SOVEREIGN_NEWS', sender='market-watchdog',
--           content='alert text', importance='high'|'info'|'critical',
--           source_device='pixi-brain', metadata={topic,sentiment,headline}
--   (Realtime already enabled on this table — alerts show up instantly)
--
-- gpu_job_queue (Phase 3):
--   Already handles image/video job lifecycle via claim_next_gpu_job()
-- ================================================================
