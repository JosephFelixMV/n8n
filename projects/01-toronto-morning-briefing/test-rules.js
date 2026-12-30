// Checks the alert rules, the AI backup and the forecast check using the formulas in the exported workflow.
// It runs without n8n, API keys or network access:  node test-rules.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const file = path.join(__dirname, 'Toronto Morning Briefing.json');
const workflow = JSON.parse(fs.readFileSync(file, 'utf8'));
const params = (name) => workflow.nodes.find((n) => n.name === name).parameters;
const fields = (name) => params(name).assignments.assignments;
const formula = (node, field) => fields(node).find((f) => f.name === field).value;

// Evaluates an n8n value such as "={{ $json.snow_cm }}" or "=High {{ $json.high_c }}°C".
function evaluate(value, $json, $) {
  const text = value.slice(1);
  const run = (code) => Function('$json', '$', `return (${code})`)($json, $);
  const whole = text.match(/^\{\{([\s\S]*)\}\}$/);
  if (whole && !whole[1].includes('{{')) return run(whole[1]);
  return text.replace(/\{\{([\s\S]*?)\}\}/g, (_, code) => run(code));
}

const quietDay = {
  time: '2026-12-16', temperature_2m_max: 2.3, temperature_2m_min: -0.5,
  apparent_temperature_min: -4.6, rain_sum: 0, snowfall_sum: 0,
  precipitation_probability_max: 4, wind_gusts_10m_max: 43.9,
};
const claudeOk = { content: [{ type: 'thinking' }, { type: 'text', text: 'Hello from Claude' }] };

const complete = ($json) =>
  evaluate(params('Forecast complete?').conditions.conditions[0].leftValue, $json);

function briefing(changes = {}, claudeReply = claudeOk) {
  const daily = {};
  for (const [key, value] of Object.entries({ ...quietDay, ...changes })) daily[key] = [value];

  const data = {};
  for (const f of fields('Pick key numbers')) data[f.name] = evaluate(f.value, { daily });
  data.alerts = evaluate(formula('Check Alert Rules', 'alerts'), data);

  const count = evaluate(params('Any alerts?').conditions.conditions[0].leftValue, data);
  if (!(count > 0)) {
    return { alerts: [], message: evaluate(formula('Write Quiet Day Message', 'message'), data) };
  }
  const plain = { message: evaluate(formula('Write Alert Message', 'message'), data) };
  const $ = () => ({ first: () => ({ json: plain }) });
  return {
    alerts: data.alerts,
    message: evaluate(formula('Choose final message', 'message'), claudeReply, $),
    writtenBy: evaluate(formula('Choose final message', 'written_by'), claudeReply, $),
  };
}

let passed = 0;
function test(name, check) {
  check();
  passed++;
  console.log(`ok - ${name}`);
}

test('quiet day sends no alert', () => assert.strictEqual(briefing().alerts.length, 0));

const limits = [
  ['snow', 'snowfall_sum', 1.9, 2, 'Snow'],
  ['rain', 'rain_sum', 4.9, 5, 'Rain'],
  ['cold', 'apparent_temperature_min', -14.9, -15, 'Extreme cold'],
  ['wind', 'wind_gusts_10m_max', 59.9, 60, 'Strong wind'],
];
for (const [name, field, below, at, label] of limits) {
  test(`${name}: just short of the limit, no alert`, () =>
    assert.strictEqual(briefing({ [field]: below }).alerts.length, 0));
  test(`${name}: exactly at the limit, alert`, () => {
    const { alerts } = briefing({ [field]: at });
    assert.strictEqual(alerts.length, 1);
    assert.ok(alerts[0].startsWith(label));
  });
}

const storm = {
  snowfall_sum: 8, rain_sum: 6, apparent_temperature_min: -18, wind_gusts_10m_max: 70,
};
test('Claude replies: its message is used', () => {
  const result = briefing(storm);
  assert.strictEqual(result.writtenBy, 'Claude');
  assert.strictEqual(result.message, 'Hello from Claude');
});
test('Claude fails: backup lists all four alerts', () => {
  const result = briefing(storm, { error: 'model not found' });
  assert.strictEqual(result.writtenBy, 'Backup');
  for (const label of ['Snow', 'Rain', 'Extreme cold', 'Strong wind']) {
    assert.ok(result.message.includes(label));
  }
});
test('Claude returns blank text: backup is used', () => {
  const result = briefing(storm, { content: [{ type: 'text', text: ' ' }] });
  assert.strictEqual(result.writtenBy, 'Backup');
});

const forecast = (changes = {}) => ({
  daily: Object.fromEntries(
    Object.entries({ ...quietDay, ...changes }).map(([key, value]) => [key, [value]])),
});
test('full forecast: passes the completeness check', () =>
  assert.strictEqual(complete(forecast()), true));
test('any missing value the rules or messages need: caught', () => {
  for (const key of Object.keys(quietDay)) {
    if (key === 'precipitation_probability_max') continue; // not used by any rule or message
    assert.strictEqual(complete(forecast({ [key]: null })), false, key);
  }
});
test('forecast request fails: caught', () =>
  assert.strictEqual(complete({ error: 'request failed' }), false));
test('incomplete forecasts go to the unavailable message', () => {
  const [, whenFalse] = workflow.connections['Forecast complete?'].main;
  assert.strictEqual(whenFalse[0].node, 'Write Unavailable Message');
});

console.log(`\n${passed} checks passed.`);
