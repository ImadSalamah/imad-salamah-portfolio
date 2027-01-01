const tables= [ ...BASE_TABLES,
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
