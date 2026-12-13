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
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  const index = atEnd ? targets.length - 1 : targets.findLastIndex(node => node.getBoundingClientRect().top <= 90);
  const link = links[Math.max(0, index)];
  const active = link.parentElement.hidden ? link.parentElement.previousElementSibling.firstElementChild : link;
  if (current === active) return;
  current?.removeAttribute('aria-current');
  current = active;
  current.setAttribute('aria-current', 'location');
}
document.addEventListener('scroll', markSection, { passive: true });
contents.addEventListener('click', markSection);
markSection();
