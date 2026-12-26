// Leave all destinations accessible when JavaScript is disabled.
const contents = document.querySelector('#contents');
for (const topic of contents.querySelectorAll('.topic')) {
  const list = topic.nextElementSibling;
  const row = document.createElement('div');
  const toggle = document.createElement('button');
  row.className = 'topic-row';
  topic.before(row);
  row.append(topic, toggle);
  list.id = topic.hash.slice(1) + '-screens';
  toggle.setAttribute('aria-controls', list.id);
  toggle.setAttribute('aria-label', topic.textContent + ' 세부 목차');
  function expand(open) {
    list.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  expand([...list.children].some(link => link.hash === location.hash));
  toggle.addEventListener('click', () => expand(list.hidden));
}

const links = [...contents.querySelectorAll('a')];
const targets = links.map(link => document.getElementById(link.hash.slice(1)));
let current;
function markSection() {
  if (!contents.getClientRects().length) return;
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  const index = atEnd ? targets.length - 1 : targets.findLastIndex(node => node.getBoundingClientRect().top <= 106);
  const link = links[Math.max(0, index)];
  const active = link.parentElement.hidden ? link.parentElement.previousElementSibling.firstElementChild : link;
  if (current === active) return;
  current?.removeAttribute('aria-current');
  current = active;
  current.setAttribute('aria-current', 'location');
}
document.addEventListener('scroll', markSection, { passive: true });
contents.addEventListener('click', markSection);

// Use fragment links as the tab state so direct links and browser history work.
const tabs = document.querySelector('.ops-tabs');
const manual = document.querySelector('#details');
function selectView() {
  const detail = manual.contains(document.getElementById(location.hash.slice(1)));
  const destination = detail ? '#details' : '#intro';
  for (const link of tabs.children) {
    if (link.hash === destination) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.querySelector('footer a').hash = destination;
  document.querySelector('.skip-link').hash = detail ? '#content' : '#intro';
  if (detail) {
    const item = links.find(link => link.hash === location.hash);
    if (item?.parentElement.hidden) item.parentElement.previousElementSibling.querySelector('button').click();
    markSection();
  }
}
window.addEventListener('hashchange', selectView);
selectView();

// Open the full management screen at the same rows shown in a case preview.
document.querySelector('#cases').addEventListener('click', event => {
  const crop = event.target.closest('.zoom-image')?.querySelector('.case-crop');
  const scroll = document.querySelector('.image-viewer[open] .viewer-scroll');
  if (!crop || !scroll) return;
  const preview = crop.querySelector('img').getBoundingClientRect();
  const fraction = (crop.getBoundingClientRect().top - preview.top) / preview.height;
  scroll.scrollTop = fraction * scroll.querySelector('img').clientHeight;
});
