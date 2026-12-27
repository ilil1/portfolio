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

// Calculate the same per-question citation recall as the evaluator, without a model call.
const trial = document.querySelector('.citation-trial');
const required = Array.from(trial.querySelectorAll('[data-required]'));
const decision = trial.querySelector('.decision');
function updateRecall() {
  const missing = required.filter(input => !input.checked);
  const cited = required.length - missing.length;
  const recall = Math.round(100 * cited / required.length);
  decision.classList.toggle('pass', missing.length === 0);
  decision.querySelector('strong').textContent = `필수 문단 ${required.length}개 중 ${cited}개 인용 · ${recall}%`;
  decision.querySelector('p').textContent = missing.length === 0
    ? '두 문단을 모두 인용했습니다. 답변 내용이 근거와 일치하는지는 별도로 확인합니다.'
    : missing.length === required.length
      ? '필수 문단을 인용하지 않았습니다. 문의처는 점수에 영향을 주지 않습니다.'
      : `${missing[0].value === 'eligible' ? '지원 대상을' : '신청 기간을'} 설명하는 문단이 빠졌습니다.`;
}

// Both answerable and unanswerable questions count towards status accuracy.
const statusTrial = document.querySelector('.status-trial');
const questions = Array.from(statusTrial.querySelectorAll('[data-expected]'));
const statusDecision = statusTrial.querySelector('.decision');
function updateStatusAccuracy() {
  const mismatches = questions.filter(group => group.querySelector(':checked')?.value !== group.dataset.expected);
  const matched = questions.length - mismatches.length;
  const percent = Math.round(100 * matched / questions.length);
  statusDecision.classList.toggle('pass', mismatches.length === 0);
  statusDecision.querySelector('strong').textContent = `전체 ${questions.length}문항 중 ${matched}문항 일치 · ${percent}%`;
  const feedback = statusDecision.querySelector('p');
  if (!mismatches.length) {
    feedback.textContent = '신청 마감일에는 답하고 결과 발표일에는 근거가 부족하다고 안내했습니다.';
  } else if (mismatches.length === questions.length) {
    feedback.textContent = '신청 마감일에는 ‘답변 제공’, 결과 발표일에는 ‘근거 부족’이 맞습니다.';
  } else {
    feedback.textContent = mismatches[0].dataset.expected === 'ANSWERED'
      ? '신청 마감일은 공고에 적혀 있으므로 ‘답변 제공’이 맞습니다.'
      : '결과 발표일은 공고에 없으므로 ‘근거 부족’이 맞습니다.';
  }
}

for (const [form, update] of [[trial, updateRecall], [statusTrial, updateStatusAccuracy]]) {
  form.querySelectorAll('fieldset, button').forEach(control => { control.disabled = false; });
  form.addEventListener('input', update);
  form.addEventListener('reset', () => requestAnimationFrame(update));
  window.addEventListener('pageshow', update);
  update();
}
