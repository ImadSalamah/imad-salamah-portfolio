import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { defaults,validateContent } from '../app/content.ts';
import { renderExperience } from '../app/experience.ts';

const template = readFileSync('app/portfolio.html', 'utf8');
const render = at => renderExperience(template, new Date(at));
const roles = html => Array.from(html.matchAll(/<span class="job-date">(.+?)<\/span>/g),
  m=>m[1].replace(/<[^>]+>/g, '')).slice(0,2);

// Midnights in Hebron, including the entire final working day.
const lastEvening = render('2027-01-18T21:59:59.999Z');
const nextMorning = render('2027-01-18T22:00:00Z');
const monthEnd = render('2027-01-31T21:59:59.999Z');
const followingMonth = render('2027-01-31T22:00:00Z');
assert.deepEqual(roles(lastEvening), ['Starting Jan 2027','Oct 2026 – Present']);
assert.deepEqual(roles(nextMorning), ['Starting Jan 2027','Oct 2026 – Jan 2027']);
assert.deepEqual(roles(monthEnd), roles(nextMorning));
assert.deepEqual(roles(followingMonth), ['Jan 2027 – Present','Oct 2026 – Jan 2027']);
assert.match(lastEvening, /At The Giving Movement, I check sales/);
assert.match(lastEvening, /I automate weekly reporting/);
for(const page of [nextMorning,monthEnd,followingMonth]){
  assert.match(page,/At The Giving Movement, I checked sales/);
  assert.match(page,/I automated the weekly trade report/);
  assert.match(page,/datetime="2027-01-18"/);
  assert.doesNotMatch(page,/my current work at The Giving Movement/);
}
for(const page of [lastEvening,nextMorning,monthEnd,followingMonth]){
  assert.match(page,/Palestinian Land Authority \(PLA\)<\/strong>\s*<span class="role">Computer Engineer/);
  assert.match(page,/id="retail-case"/);
  assert.doesNotMatch(page,/__(?:PLA|TGM|RETAIL)_/);
  assert.ok(page.indexOf('Palestinian Land Authority') < page.indexOf('<strong>The Giving Movement'));
}
console.log('Verified experience dates, employer order and report descriptions across both Hebron midnights.');

const {skills,certificates,photo,degree,...legacy}=defaults;
const migrated=validateContent(legacy);
assert.deepEqual(migrated.skills,skills);
assert.deepEqual(migrated.certificates,certificates);
assert.equal(migrated.photo,photo);
assert.equal(migrated.degree,degree);
const empty=renderExperience(template,new Date(),{...defaults,skills:[],certificates:[],photo:'',degree:''});
assert.doesNotMatch(empty,/id="skills"|href="#skills"|id="training"|href="#training"|class="portrait"|View degree certificate|__(SKILLS|TRAINING|PORTRAIT)__/);
assert.match(empty,/id="education"/);
console.log('Verified existing publications and empty profile, skill and training sections.');
