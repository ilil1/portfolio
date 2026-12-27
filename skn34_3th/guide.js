// Keep the manual accessible from existing chapter and diagram links.
const intro = document.getElementById('intro');
const details = document.getElementById('details');
const tabs = document.querySelectorAll('.guide-tabs a');
function selectView() {
  const target = document.getElementById(location.hash.slice(1));
  const inManual = details.contains(target);
  const current = inManual ? '#details' : '#intro';
  if (target?.tagName === 'DETAILS') target.open = true;
  for (const tab of tabs) {
    if (tab.hash === current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  document.querySelector('.skip-link').hash = inManual ? '#content' : current;
  document.querySelector('.back-top').hash = current;
  if (!CSS.supports('selector(:has(:target))')) {
    intro.hidden = inManual;
    details.hidden = !inManual;
    if (target) target.scrollIntoView();
  }
}
window.addEventListener('hashchange', selectView);
window.addEventListener('pageshow', selectView);
selectView();

// Local examples use fixed inputs from the documentation and never call an API.
const example = document.querySelector('.simulator');
const relevance = example.querySelector('#relevance');
const format = example.querySelector('#format');
const result = example.querySelector('.result');
function scoreExample() {
  const meaning = relevance.valueAsNumber;
  const fit = format.valueAsNumber;
  for (const input of [relevance, format]) {
    example.querySelector('output[for="' + input.id + '"]').value = input.value + ' / ' + input.max + '점';
  }
  const region = example.elements.region.value;
  let decision = '후보 유지';
  let explanation = '의미 관련성이 20점 이상이고 지역 조건에 맞습니다.';
  if (meaning < 20 || region === 'mismatch') {
    decision = '후보 제외';
    explanation = [
      meaning < 20 ? '의미 관련성이 20점 미만입니다.' : '',
      region === 'mismatch' ? '부산 기업은 서울 한정 공고에 신청할 수 없습니다.' : ''
    ].filter(Boolean).join(' ');
  } else if (region === 'unknown') {
    decision = '추가 확인';
    explanation = '지역 조건을 확인할 수 없어 후보에 남기고 UNKNOWN으로 표시합니다.';
  }
  result.classList.toggle('excluded', decision === '후보 제외');
  result.classList.toggle('unknown', decision === '추가 확인');
  result.querySelector('span').textContent = '2 × (' + meaning + ' + ' + fit + ') = ' + 2 * (meaning + fit) + '점';
  result.querySelector('strong').textContent = decision;
  result.querySelector('p').textContent = explanation;
}
example.querySelector('fieldset').disabled = false;
example.addEventListener('input', scoreExample);
example.addEventListener('reset', () => requestAnimationFrame(scoreExample));
window.addEventListener('pageshow', scoreExample);
scoreExample();

const samples = [
  ['어떻게 신청하나요?', '온라인으로 신청할 수 있습니다.', 0],
  ['신청 마감일은 언제인가요?', '10월 31일까지 신청할 수 있습니다.', 1],
  ['기업이 부담할 금액은 얼마인가요?', '두 구간에 자부담 정보가 없어 확인이 필요합니다.', null]
];
const questions = document.querySelectorAll('.evidence .questions button');
const excerpts = document.querySelectorAll('.excerpt p');
questions.forEach((button, index) => {
  button.addEventListener('click', () => {
    const [question, reply, citation] = samples[index];
    questions.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelector('.example-reply p').textContent = question;
    document.querySelector('.example-reply strong').textContent = reply;
    excerpts.forEach((item, i) => item.classList.toggle('chosen', i === citation));
  });
});

const stages = document.querySelectorAll('.stages button');
const panes = document.querySelectorAll('.stage-view section');
const nextStage = document.querySelector('.stage-actions button');
let selected = 0;
function showStage(index) {
  selected = index;
  stages.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  panes.forEach((pane, i) => { pane.hidden = i !== index; });
  document.querySelector('.stage-actions span').textContent = (index + 1) + ' / ' + stages.length;
  nextStage.textContent = index === stages.length - 1 ? '처음부터 보기 ↺' : '다음 단계 →';
}
stages.forEach((button, i) => button.addEventListener('click', () => showStage(i)));
nextStage.addEventListener('click', () => showStage((selected + 1) % stages.length));


// The preview also works in browsers without a built-in PDF viewer.
const reader = document.querySelector('.report-reader');
const pageList = reader.querySelector('select');
const [previousPage, nextPage] = reader.querySelectorAll('button');
const zoomPage = reader.querySelector('a');
const reportImage = reader.querySelector('img');
function displayPage(index) {
  const option = pageList.options[index];
  if (!option) return;
  pageList.selectedIndex = index;
  previousPage.disabled = index === 0;
  nextPage.disabled = index === pageList.options.length - 1;
  zoomPage.href = './assets/report/page-' + option.value + '.webp';
  reportImage.src = zoomPage.href;
  reportImage.alt = '기술 보고서 ' + option.text;
}
previousPage.addEventListener('click', () => displayPage(pageList.selectedIndex - 1));
nextPage.addEventListener('click', () => displayPage(pageList.selectedIndex + 1));
pageList.addEventListener('change', () => displayPage(pageList.selectedIndex));
window.addEventListener('pageshow', () => displayPage(pageList.selectedIndex));


// The two dates refer to different versions of one example announcement.
const publication = document.querySelector('.version-example');
const states = publication.querySelectorAll('button');
const [indexState, sourceDate, resultDate] = publication.querySelectorAll('dd');
const timeline = [
  ['11월 15일 준비 중', '10월 31일', '새 버전을 준비하는 동안 기존 공개본을 계속 사용합니다.'],
  ['11월 15일 준비 완료', '11월 15일', '두 검색 색인을 준비하고 최신 수집 작업임을 확인해 새 마감일을 공개했습니다.'],
  ['벡터 색인 준비 실패', '10월 31일', '키워드 색인만 준비되어 새 마감일을 공개하지 않습니다. 기존 공고는 유지됩니다.']
];
states.forEach((button, i) => button.addEventListener('click', () => {
  states.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  const [indexLabel, date, explanation] = timeline[i];
  indexState.textContent = indexLabel;
  sourceDate.textContent = date;
  resultDate.textContent = date;
  publication.querySelector('p').textContent = explanation;
}));

// Diagrams use local examples. Measure only when a connector's layout changes.
(() => {
  if (!window.IntersectionObserver || !window.ResizeObserver) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const all = (el, selector) => Array.from(el.querySelectorAll(selector));
  const line = (x, y, endX, endY) => 'M' + x + ' ' + y + 'L' + endX + ' ' + endY;
  const pad = n => String(n).padStart(2, '0');

  // A step can follow a labeled arrow, a custom curve, or just highlight a store.
  function step(from, to, text, route, label) {
    return { from, to, text, route, label };
  }
  function between(a, b) {
    if (b.top >= a.bottom) return line(a.x, a.bottom, b.x, b.top);
    if (a.left >= b.right) return line(a.left, a.y, b.right, b.y);
    return line(a.right, a.y, b.left, b.y);
  }

  function animate(figure, name, steps, onSelect) {
    figure.classList.add('trace');
    all(figure, '.routes div, .rank, .final-rank, .blueprint-flow div, .layers li, .runtime li')
      .forEach(node => node.classList.add('trace-node'));
    const player = document.createElement('aside');
    player.className = 'trace-bar';
    player.setAttribute('role', 'group');
    player.setAttribute('aria-label', name + ' 흐름');
    player.innerHTML = '<b class="trace-count"></b><span class="trace-label"></span>' +
      '<button type="button"></button><button type="button"><svg aria-hidden="true" viewBox="0 0 20 20">' +
      '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 3v5h5 M3 8a7 7 0 1 1 .8 6"/></svg></button>';
    const counter = player.querySelector('b');
    const [toggle, restart] = player.querySelectorAll('button');
    const labels = steps.map(({ text }) => {
      const caption = document.createElement('span');
      caption.textContent = text;
      player.querySelector('.trace-label').append(caption);
      return caption;
    });

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('trace-signal');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<path/><circle r="4.4"/>';
    const trail = svg.querySelector('path');
    const marker = svg.querySelector('circle');
    svg.style.opacity = 0;
    const links = steps.filter(item => item.lookup);
    if (links.length) {
      const wires = document.createElementNS(svg.namespaceURI, 'svg');
      wires.setAttribute('aria-hidden', 'true');
      wires.classList.add('trace-links');
      for (const link of links) {
        link.wire = document.createElementNS(svg.namespaceURI, 'path');
        wires.append(link.wire);
      }
      figure.append(wires);
    }
    const timeline = figure.matches('ol');
    if (timeline) {
      // Keep the ordered list limited to its three list items.
      const wrap = document.createElement('div');
      wrap.className = 'trace';
      figure.before(wrap);
      wrap.append(figure, svg);
      wrap.after(player);
    } else {
      figure.append(svg, player);
    }

    let index = 0, elapsed = 0, last = 0, frame = 0, length = 0;
    let visible = false, paused = reduced.matches;
    let active = [];
    const duration = 2500;
    function measure() {
      const origin = svg.getBoundingClientRect();
      if (!origin.width) return;
      function box(el) {
        const r = el.getBoundingClientRect();
        const left = r.left - origin.left, top = r.top - origin.top;
        return { left, top, right: left + r.width, bottom: top + r.height,
          x: left + r.width / 2, y: top + r.height / 2, w: r.width, h: r.height };
      }
      for (const link of links) {
        link.wire.setAttribute('d', link.route(box));
        link.wire.classList.toggle('live-link', link === steps[index]);
      }
      const { from, to, route } = steps[index];
      length = 0;
      if (to) {
        trail.setAttribute('d', route ? route(box) : between(box(from), box(to)));
        length = trail.getTotalLength();
        const tail = Math.min(23, length * .4);
        trail.setAttribute('stroke-dasharray', tail + ' ' + (length + tail));
      }
      draw();
    }
    function draw() {
      const { from, to, label } = steps[index];
      const p = Math.min(1, Math.max(0, (elapsed / duration - .12) / .68));
      const next = [to && p > .68 ? to : from, label].filter(Boolean);
      if (active[0] !== next[0] || active[1] !== next[1]) {
        active.forEach(node => node.classList.remove('tracing'));
        next.forEach(node => node.classList.add('tracing'));
        active = next;
      }
      svg.style.opacity = length ? Math.min(1, p * 7, (1 - p) * 7) : 0;
      if (!length || p === 0 || p === 1) return;
      const distance = p * length;
      const dot = trail.getPointAtLength(distance);
      marker.setAttribute('cx', dot.x);
      marker.setAttribute('cy', dot.y);
      trail.setAttribute('stroke-dashoffset', Math.min(23, length * .4) - distance);
    }
    function select(n) {
      labels[index].classList.remove('trace-shown');
      index = n;
      onSelect?.(index);
      labels[index].classList.add('trace-shown');
      counter.textContent = pad(index + 1) + ' / ' + pad(steps.length);
      elapsed = 0;
      measure();
    }
    function tick(now) {
      if (last && now - last < 30) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (last) elapsed += Math.min(now - last, 100);
      last = now;
      if (elapsed >= duration) select((index + 1) % steps.length);
      else draw();
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !paused && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function setPaused(value) {
      paused = value;
      toggle.title = paused ? '재생' : '일시정지';
      toggle.setAttribute('aria-label', name + ' 흐름 ' + toggle.title);
      const icon = paused ? 'M5 3L17 10L5 17Z' : 'M5 3h3.5v14H5ZM12 3h3.5v14H12Z';
      toggle.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20"><path d="' + icon + '"/></svg>';
      sync();
    }
    restart.title = '처음부터 재생';
    restart.setAttribute('aria-label', name + ' 흐름 ' + restart.title);
    toggle.addEventListener('click', () => setPaused(!paused));
    restart.addEventListener('click', () => { select(0); setPaused(false); });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', () => setPaused(reduced.matches));
    const observer = new ResizeObserver(measure);
    observer.observe(figure);
    for (const row of all(figure, '.nodes, .blueprint-flow, .routes, ol')) observer.observe(row);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { rootMargin: '-75px 0px -5% 0px' }).observe(figure);
    setPaused(paused);
    select(0);
  }

  const architecture = intro.querySelector('.architecture');
  const [web, core, ai] = all(architecture, '.nodes > div:not(.exchange)');
  const [request, response, evaluate, scores] = all(architecture, '.exchange span');
  const [mysql, elastic, qdrant] = all(architecture, 'figcaption span');
  function lookupStore(server, store, text) {
    const query = step(server, store, text, box => {
      const x = box(server).x, y = box(server.parentElement).bottom + 4;
      const dest = box(store), end = dest.top - 4;
      const mid = (y + end) / 2;
      const turn = Math.sign(dest.x - x) * Math.min(7, Math.abs(dest.x - x) / 2);
      return `M${x} ${y}V${mid - 7}Q${x} ${mid} ${x + turn} ${mid}H${dest.x - turn}Q${dest.x} ${mid} ${dest.x} ${mid + 7}V${end}`;
    });
    query.lookup = true;
    return query;
  }
  function transfer(from, to, arrow, text) {
    return step(from, to, text, box => {
      const r = box(arrow);
      if (arrow === request || arrow === evaluate) return line(r.left, r.bottom + 3.5, r.right, r.bottom + 3.5);
      return line(r.right, r.top - 3.5, r.left, r.top - 3.5);
    }, arrow);
  }
  animate(architecture, '서비스', [
    transfer(web, core, request, '서울·설비 구매 조건을 Core에 전달합니다.'),
    lookupStore(core, mysql, 'Core가 MySQL에서 공개된 공고를 확인합니다.'),
    lookupStore(core, elastic, 'Core가 Elasticsearch에 키워드 검색을 요청합니다.'),
    transfer(core, ai, evaluate, 'AI Service에 의미 검색을 요청합니다.'),
    lookupStore(ai, qdrant, 'AI Service가 Qdrant에서 의미가 가까운 공고를 찾습니다.'),
    transfer(ai, core, scores, '의미 검색 결과를 Core에 돌려줍니다.'),
    step(core, null, 'Core가 RRF로 두 목록을 합칩니다.'),
    transfer(core, ai, evaluate, '검색 조건과 후보 공고를 보내 평가합니다.'),
    transfer(ai, core, scores, 'AI Service가 점수와 이유를 반환합니다.'),
    transfer(core, web, response, 'Core가 검증한 추천 목록을 전달합니다.')
  ], index => {
    const searching = index >= 3 && index <= 5;
    evaluate.textContent = searching ? '의미 검색' : '평가 요청';
    scores.textContent = searching ? '공고 후보' : '점수·이유';
  });

  const pipeline = intro.querySelector('.pipeline');
  const [keywords, semantic, rrf, llm, result] = all(pipeline, '.routes div, .rank, .final-rank');
  function merge(source) {
    return box => {
      const a = box(source), b = box(rrf);
      if (narrow.matches) {
        const y = a.bottom + 18, turn = a.x < b.x ? 7 : -7;
        return `M${a.x} ${a.bottom}V${y - 7}Q${a.x} ${y} ${a.x + turn} ${y}H${b.x}V${b.top}`;
      }
      // Follow the two arms of the existing 90 × 110 SVG, including the shared exit.
      const r = box(pipeline.querySelector('.merge'));
      const x = n => r.left + r.w * n / 90;
      const y = n => r.top + r.h * (source === keywords ? n : 110 - n) / 110;
      return `M${x(0)} ${y(1)}H${x(22)}Q${x(35)} ${y(1)} ${x(35)} ${y(14)}V${y(42)}Q${x(35)} ${y(55)} ${x(48)} ${y(55)}H${x(89)}`;
    };
  }
  animate(pipeline, '추천 후보 선정', [
    step(keywords, rrf, '키워드 검색 순위를 RRF에 전달합니다.', merge(keywords)),
    step(semantic, rrf, '의미 검색 순위까지 합쳐 최대 20개를 고릅니다.', merge(semantic)),
    step(rrf, llm, 'LLM이 지원 목적과 지원 형태를 평가합니다.'),
    step(llm, result, '자격 조건을 검토한 뒤 최대 5개를 추천합니다.')
  ]);

  const blueprint = intro.querySelector('.blueprint');
  const cards = all(blueprint, '.blueprint-flow div');
  animate(blueprint, '추천 요청과 응답', [
    '서울에서 부산으로 바꾼 조건으로 검색합니다.',
    'Core가 검색 조건과 후보 공고를 AI Service에 보냅니다.',
    '의미 30점과 지원 형태 8점을 더해 2배로 환산합니다.',
    'Core가 공고 ID와 76점의 계산 근거를 확인합니다.',
    'React가 공고 정보와 추천 이유를 함께 표시합니다.'
  ].map((text, i) => {
    const a = cards[i], b = cards[i + 1];
    if (i === 2) return step(a, b, text);
    const arrow = a.nextElementSibling;
    return step(a, b, text, box => {
      const r = box(arrow), y = r.bottom - .75;
      if (narrow.matches) return line(r.x - 37.5, r.top, r.x - 37.5, r.bottom);
      return i < 2 ? line(r.left, y, r.right, y) : line(r.right, y, r.left, y);
    }, arrow);
  }));

  const timeline = intro.querySelector('.steps');
  const [chunks, lookup, citation] = timeline.children;
  function rail(node) {
    return box => {
      const r = box(node);
      const x = r.left + (narrow.matches ? 17.5 : 20.5);
      return line(x, r.top + (narrow.matches ? 42 : 48), x, r.bottom - 8);
    };
  }
  animate(timeline, '원문 질문', [
    step(chunks, lookup, '공고별로 저장한 구간에서 질문과 가까운 내용을 찾습니다.', rail(chunks)),
    step(lookup, citation, 'Core가 확인한 구간만 AI에 보냅니다.', rail(lookup)),
    step(citation, null, '인용한 구간이 실제로 전달한 원문에 있는지 확인합니다.')
  ]);

  // Rows are independent examples. Never connect one row's exit to another's entry.
  function rows(figure, texts) {
    return all(figure, 'ol').flatMap((row, i) => {
      const cells = Array.from(row.children);
      return texts[i].map((text, j) => step(cells[j], cells[j + 1], text, null, row.previousElementSibling));
    });
  }
  const backend = intro.querySelector('#backend .layers');
  const [controller, service] = all(backend, 'figcaption b');
  animate(backend, '백엔드', [
    step(controller, service, 'Controller가 요청을 받아 Service를 호출합니다.', box => {
      const r = box(backend.querySelector('figcaption i'));
      return line(r.left, r.y, r.right, r.y);
    }),
    ...rows(backend, [
      ['Repository가 공고 조회를 요청합니다.', 'Mapper가 실행할 SQL을 XML에서 찾습니다.', 'MySQL에서 공고 원본을 읽습니다.'],
      ['Facade가 Client를 통해 평가를 요청합니다.', 'Client가 AI Service에 후보 공고를 보냅니다.'],
      ['색인 준비는 Client에서 검색 엔진이나 AI Service를 호출합니다.']
    ])
  ]);

  const frontend = intro.querySelector('.dependencies');
  const [view, useCase, repo] = all(frontend, '.runtime li');
  animate(frontend, '공고 목록 조회', [
    step(view, useCase, 'ViewModel이 조회 조건을 UseCase에 넘깁니다.'),
    step(useCase, repo, 'UseCase가 Repository를 통해 공고 목록을 요청합니다.'),
    step(repo, useCase, 'Data에서 서버 응답을 검증하고 업무 모델로 변환합니다.'),
    step(useCase, view, 'ViewModel이 목록을 받아 화면 상태를 갱신합니다.')
  ]);

  const network = intro.querySelector('.network');
  animate(network, '네트워크와 배포', rows(network, [
    ['Vercel이 API 요청을 CloudFront로 전달합니다.', 'CloudFront가 비공개 EC2의 Nginx로 연결합니다.', 'Nginx가 확인한 요청을 Core API에 전달합니다.'],
    ['EC2가 외부로 보낸 요청이 NAT Gateway를 거칩니다.', 'NAT Gateway가 인터넷 게이트웨이로 요청을 보냅니다.', '외부 API에 요청이 도착합니다.'],
    ['Core가 DB에 연결할 때 인증서와 호스트명을 검증합니다.', '검증을 통과하면 RDS에 연결합니다.'],
    ['GitHub의 main 변경으로 CodeBuild가 시작됩니다.', '검사를 통과한 이미지를 ECR에 게시합니다.', 'CodeBuild가 SSM을 통해 EC2에 배포를 요청합니다.']
  ]));
})();
