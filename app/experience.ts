// The internship has a confirmed last day. The next appointment has only a
// starting month, so don't guess a day or treat the next morning as day one.
const lastDay = '2027-01-18';
const startMonth = '2027-01';
const localDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Hebron', year: 'numeric', month: '2-digit', day: '2-digit'
});
const month = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', year: 'numeric'
});
const label = (isoMonth:string) => month.format(new Date(isoMonth + '-01T00:00:00Z'));

export function renderExperience(html:string, now = new Date()) {
  const today = localDate.format(now);
  const finished = today > lastDay;
  const started = today.slice(0, 7) > startMonth;
  const roleMonth = `<time datetime="${startMonth}">${label(startMonth)}</time>`;
  const end = `<time datetime="${lastDay}">${label(lastDay.slice(0, 7))}</time>`;
  const bio = finished
    ? 'At The Giving Movement, I checked sales and stock reports against the original data to catch errors before the team used them.'
    : 'At The Giving Movement, I check sales and stock reports against the original data to catch errors before the team uses them.';
  const reports = finished
    ? 'I automated the weekly trade report in Google Sheets so the team could compare sales, targets and inventory across stores and online.'
    : 'I automate weekly reporting in Google Sheets so the team can compare sales, targets and inventory across stores and online.';
  return html
    .replace('__PLA_PERIOD__', started ? roleMonth + ' – Present' : 'Starting ' + roleMonth)
    .replace('__TGM_END__', finished ? end : 'Present')
    .replace('__RETAIL_BIO__', bio)
    .replace('__RETAIL_REPORTS__', reports);
}
