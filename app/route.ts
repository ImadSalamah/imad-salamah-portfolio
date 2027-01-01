import html from './portfolio.html?raw';
import { renderExperience } from './experience';

import { isPortfolioOwner } from './owner';
export const dynamic = 'force-dynamic';
const requestCopy = '<a class="credential" href="mailto:eamdasalamah@gmail.com?subject=Degree%20certificate%20request"><svg aria-hidden="true"><use href="#award"/></svg>Request a copy of my degree</a>';

export function GET(request: Request) {
  // Use the origin hosting this version, never the address of a different deployment.
  const origin = new URL(request.url).origin;
  const owner = isPortfolioOwner(request);
  const page = renderExperience(html).replaceAll('__SITE_ORIGIN__', origin)
    .replace('__DEGREE_ACTION__', requestCopy)
    .replace('<!--owner-tools-->', owner ? '<a class="owner-link" referrerpolicy="no-referrer" href="/__DASHBOARD_SEGMENT__">Dashboard</a>' : '');
  return new Response(page, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  });
}
