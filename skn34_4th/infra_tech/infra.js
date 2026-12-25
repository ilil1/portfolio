const manual = document.querySelector('#details');
const tabs = document.querySelectorAll('.infra-tabs a');

// Diagram and chapter links shared before the introduction was added still open the manual.
function showTab() {
  const detail = manual.contains(document.getElementById(location.hash.slice(1)));
  const destination = detail ? '#details' : '#intro';
  for (const tab of tabs) {
    if (tab.hash === destination) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  document.querySelector('.skip-link').hash = detail ? '#content' : '#intro';
  document.querySelector('.back-top').hash = destination;
}
window.addEventListener('hashchange', showTab);
showTab();

// With 100 requests, each incident corresponds to one percentage point.
const trial = document.querySelector('.trial');
trial.querySelector('fieldset').disabled = false;
const decision = trial.querySelector('.decision');
function judge() {
  const exceeded = [];
  for (const input of trial.querySelectorAll('input')) {
    const value = input.valueAsNumber;
    const output = trial.querySelector('output[for="' + input.id + '"]');
    const overLimit = value > 5;
    output.value = value + '건 · ' + value + '%';
    output.classList.toggle('exceeded', overLimit);
    if (overLimit) exceeded.push(input.id === 'errors' ? '오류율' : '지연율');
  }
  const pass = exceeded.length === 0;
  decision.classList.toggle('pass', pass);
  decision.querySelector('strong').textContent = pass ? '새 버전으로 전환' : '기존 버전 유지';
  decision.querySelector('p').textContent = pass
    ? '오류율과 지연율이 모두 5% 이하입니다.'
    : exceeded.join('과 ') + '이 5%를 넘어 전체 전환을 중단합니다.';
}
trial.addEventListener('input', judge);
trial.addEventListener('reset', () => requestAnimationFrame(judge));
window.addEventListener('pageshow', judge);
