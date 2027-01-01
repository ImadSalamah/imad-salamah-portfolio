const tables= [ ...BASE_TABLES,
  `CREATE TABLE IF NOT EXISTS portfolio_content (
    id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL DEFAULT 0, payload TEXT,
    cv_version INTEGER NOT NULL DEFAULT 0, cv_size INTEGER NOT NULL DEFAULT 0
  )`,
  'INSERT OR IGNORE INTO portfolio_content (id) VALUES (1)',
  'CREATE TABLE IF NOT EXISTS portfolio_cv (part INTEGER PRIMARY KEY, data TEXT NOT NULL)',
  `CREATE TABLE IF NOT EXISTS portfolio_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT, version INTEGER NOT NULL, payload TEXT NOT NULL,
    cv_version INTEGER NOT NULL, cv_size INTEGER NOT NULL, reason TEXT NOT NULL, saved_at INTEGER NOT NULL,
    UNIQUE(version,cv_version)
  )`,
  `CREATE TABLE IF NOT EXISTS portfolio_cv_versions (
    revision INTEGER NOT NULL, part INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(revision,part)
  )`,
  `CREATE TABLE IF NOT EXISTS portfolio_media (
    file TEXT NOT NULL, part INTEGER NOT NULL, data TEXT NOT NULL, linked INTEGER NOT NULL DEFAULT 0,
    created INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY(file,part)
  )`,
  `CREATE TABLE IF NOT EXISTS portfolio_alerts (
    id TEXT PRIMARY KEY, status TEXT NOT NULL, requested INTEGER NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS alerts_by_time ON portfolio_alerts(requested)',
  `CREATE TABLE IF NOT EXISTS portfolio_owner (
    id INTEGER PRIMARY KEY CHECK (id = 1), email TEXT NOT NULL, salt TEXT NOT NULL,
    verifier TEXT, setup_device TEXT, setup_expires INTEGER NOT NULL DEFAULT 0
  )`,
  'CREATE TABLE IF NOT EXISTS login_attempts (bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL, until_time INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS attempt_expiry ON login_attempts(until_time)',
  'CREATE TABLE IF NOT EXISTS owner_sessions (digest TEXT PRIMARY KEY, owner TEXT NOT NULL, subject TEXT NOT NULL, expires INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS session_expiry ON owner_sessions(expires)',
  'CREATE INDEX IF NOT EXISTS messages_by_date ON contact_messages(received_at DESC, id DESC)'
];
let ready:Promise<void>|undefined;
export function prepareDb(db:D1Database){
  // Bootstrap a new Pages D1 binding once in this isolate, without writing
  // to existing records. Retry a failed first initialization on the next call.
  if(!ready) ready=db.batch(tables.map(sql=>db.prepare(sql))).then(()=>{}).catch(err=>{ready=undefined;throw err;});
  return ready;
}
