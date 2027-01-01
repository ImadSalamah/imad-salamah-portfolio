declare const PUBLIC_DEGREE_LINK:string;
declare const BASE_TABLES:string[];
declare namespace Cloudflare {
  interface Env {
    ASSETS: Fetcher;
    DB?: D1Database;
    OWNER_ROUTE?:string;
    OWNER_EMAIL?:string;
    ALERT_EMAIL?:string;
  }
}
// Cloudflare extends Web Crypto beyond the browser DOM declarations.
interface SubtleCrypto {
  timingSafeEqual(left:Uint8Array,right:Uint8Array):boolean;
}
