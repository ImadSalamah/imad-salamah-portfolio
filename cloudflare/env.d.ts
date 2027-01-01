declare const PUBLIC_DEGREE_LINK:string;
declare const BASE_TABLES:string[];
declare namespace Cloudflare {
  interface Env {
    ASSETS: Fetcher;
    DB?: D1Database;
    GOOGLE_CLIENT_ID?:string;
    OWNER_ROUTE?:string;
    OWNER_EMAIL?:string;
    OWNER_GOOGLE_SUB?:string;
  }
}
