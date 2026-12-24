#!/usr/bin/env node
// Node 20.19+. Run from the lesson project. Only the official V3 SSE API is supported.
import {createHash, randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {loadEnvFile} from 'node:process';

const officialEndpoint = 'https://openspeech.bytedance.com/api/v3/tts/unidirectional/sse';
class LessonError extends Error {}
function check(ok, message) { if (!ok) throw new LessonError(message); }
const hash = (value) => createHash('sha256').update(value).digest('hex');

function configuration() {
  const names = ['API_KEY', 'SPEAKER_ID', 'RESOURCE_ID', 'MODEL', 'ENDPOINT'];
  const config = {};
  for (const name of names) {
    const variable = 'VOLCANO_TTS_' + name;
    check(process.env[variable]?.trim(), 'Set the environment variable ' + variable);
    config[name] = process.env[variable].trim();
  }
  check(config.ENDPOINT === officialEndpoint, 'Use the official HTTPS unidirectional SSE endpoint.');
  return config;
}

function probe(path) {
  const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0',
    '-show_entries', 'stream=duration', '-of', 'default=nw=1:nk=1', path], {encoding: 'utf8', stdio: ['ignore','pipe','ignore']}).trim());
  check(Number.isFinite(seconds) && seconds > 0, 'Cannot measure the recording.');
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-i', path, '-map', '0:a:0', '-f', 'null', '-'], {stdio: 'ignore'});
  return seconds;
}

function convert(source, dest) {
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-i', source, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', dest], {stdio:'ignore'});
  return probe(dest);
}

async function readSse(stream) {
  const chunks = [], words = [];
  const decoder = new TextDecoder();
  let pending = '', data = [], terminal = false, size = 0;
  function finishEvent() {
    if (!data.length) return;
    let event;
    try { event = JSON.parse(data.join('\n')); } catch { throw new LessonError('Invalid SSE JSON.'); }
    data = [];
    check(event.code === 0 || event.code === 20000000, 'TTS returned an unsuccessful event.');
    if (event.code === 20000000) terminal = true;
    if (event.data != null && event.data !== '') {
      check(typeof event.data === 'string' && event.data.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(event.data), 'Invalid base64 audio payload.');
      const bytes = Buffer.from(event.data, 'base64');
      size += bytes.length;
      check(size <= 48_000_000, 'Audio segment exceeds size limit.');
      chunks.push(bytes);
    }
    if (Array.isArray(event.sentence?.words)) {
      for (const {word,startTime,endTime} of event.sentence.words) {
        if (typeof word === 'string' && Number.isFinite(startTime) && Number.isFinite(endTime))
          words.push({word,startTime,endTime});
      }
    }
  }
  function line(value) {
    if (value === '') finishEvent();
    else if (value.startsWith('data:')) data.push(value.slice(5).replace(/^ /,''));
  }
  for await (const bytes of stream) {
    pending += decoder.decode(bytes, {stream:true});
    let next = pending.indexOf('\n');
    while (next >= 0) {
      line(pending.slice(0,next).replace(/\r$/,''));
      pending = pending.slice(next + 1);
      next = pending.indexOf('\n');
    }
    check(pending.length < 8_000_000, 'SSE event exceeds size limit.');
  }
  pending += decoder.decode();
  if (pending) line(pending.replace(/\r$/,''));
  finishEvent();
  check(terminal && size > 0, 'Incomplete SSE stream. No recording published.');
  return {audio: Buffer.concat(chunks), words};
}

function mediaPath(root, file) {
  check(typeof file === 'string' && !isAbsolute(file) && file.endsWith('.wav'), 'Choose a relative .wav output path.');
  const target = resolve(root, file);
  const rel = relative(root, target);
  check(rel && rel !== '..' && !rel.startsWith('..' + sep), 'Voice path must be inside public.');
  mkdirSync(dirname(target), {recursive:true});
  const actual = relative(root, realpathSync(dirname(target)));
  check(actual !== '..' && !actual.startsWith('..' + sep) && !isAbsolute(actual), 'Voice path leaves public.');
  if (existsSync(target)) {
    const actualFile = relative(root, realpathSync(target));
    check(actualFile !== '..' && !actualFile.startsWith('..' + sep) && !isAbsolute(actualFile), 'Voice file leaves public.');
  }
  return target;
}

async function generate(scene, root) {
  const target = mediaPath(root, scene.audio);
  const spoken = scene.ttsText ?? scene.narration;
  check(typeof spoken === 'string' && spoken.trim(), scene.id + ': missing spoken text.');
  const prefix = target.slice(0,-4), raw = prefix + '.raw.mp3', metadata = prefix + '.words.json';
  const textHash = hash(spoken);
  if (existsSync(target)) {
    const seconds = probe(target);
    if (existsSync(metadata)) {
      const saved = JSON.parse(readFileSync(metadata, 'utf8'));
      if (saved.adapter === 'dsa-volcano-v1') {
        check(saved.textHash === textHash, scene.id + ': text differs; use a new take filename.');
        if (['SPEAKER_ID','RESOURCE_ID','MODEL','ENDPOINT'].every(k=>process.env['VOLCANO_TTS_'+k]?.trim())) {
          const requested = ['SPEAKER_ID','RESOURCE_ID','MODEL','ENDPOINT'].map(k=>process.env['VOLCANO_TTS_'+k].trim());
          check(saved.configHash === hash(JSON.stringify(requested)), scene.id + ': voice settings differ; use a new take filename.');
        }
      }
    }
    console.log(scene.id + ': reused ' + seconds.toFixed(3) + ' s');
    return;
  }
  const config = configuration();
  const configHash = hash(JSON.stringify([config.SPEAKER_ID,config.RESOURCE_ID,config.MODEL,config.ENDPOINT]));
  const lock = target + '.lock';
  try { mkdirSync(lock); } catch { throw new LessonError(scene.id + ': take is locked. Check for another active run.'); }
  let tmp;
  try {
    tmp = mkdtempSync(join(dirname(target),'.dsa-take-'));
    check(!existsSync(target), scene.id + ': recording already supplied during this run. Re-run to reuse it.');
    if (existsSync(raw) || existsSync(metadata)) {
      check(existsSync(raw) && existsSync(metadata), scene.id + ': incomplete local checkpoint. Choose a fresh take path.');
      const saved = JSON.parse(readFileSync(metadata, 'utf8'));
      check(saved.adapter === 'dsa-volcano-v1' && saved.terminal && saved.textHash === textHash &&
        saved.configHash === configHash && saved.rawHash === hash(readFileSync(raw)), 'Existing checkpoint differs; use a new take filename.');
    } else {
      const response = await fetch(config.ENDPOINT, {method:'POST', redirect:'error', signal:AbortSignal.timeout(120_000),
        headers:{'Content-Type':'application/json','X-Api-Key':config.API_KEY,'X-Api-Resource-Id':config.RESOURCE_ID,'X-Api-Request-Id':randomUUID()},
        body:JSON.stringify({user:{uid:'dsa-lesson'},req_params:{text:spoken,speaker:config.SPEAKER_ID,model:config.MODEL,
          audio_params:{format:'mp3',sample_rate:24000,bit_rate:128000,enable_subtitle:true}}})});
      check(response.ok && response.body, scene.id + ': TTS returned HTTP ' + response.status);
      const result = await readSse(response.body);
      const tempRaw = join(tmp,'stream.mp3'), tempMeta = join(tmp,'words.json');
      writeFileSync(tempRaw,result.audio);
      probe(tempRaw);
      writeFileSync(tempMeta,JSON.stringify({adapter:'dsa-volcano-v1',terminal:true,textHash,configHash,
        rawHash:hash(result.audio),words:result.words},null,2)+'\n');
      renameSync(tempRaw,raw);
      renameSync(tempMeta,metadata);
    }
    const wav = join(tmp,'take.wav');
    const seconds = convert(raw,wav);
    renameSync(wav,target);
    console.log(scene.id + ': ready ' + seconds.toFixed(3) + ' s');
  } finally {
    if (tmp) rmSync(tmp,{recursive:true,force:true});
    rmSync(lock,{recursive:true,force:true});
  }
}

async function main() {
  const [file, publicPath, ...only] = process.argv.slice(2);
  check(file && publicPath, 'Usage: node volcano_voice.mjs lesson.json public [scene-id ...]');
  if (existsSync('.env.local')) loadEnvFile('.env.local');
  mkdirSync(publicPath,{recursive:true});
  const root = realpathSync(publicPath);
  const {scenes} = JSON.parse(readFileSync(file,'utf8'));
  check(Array.isArray(scenes), 'Lesson requires scenes.');
  const ids = new Set(), paths = new Set();
  const selected = scenes.filter(s => s.narration && (!only.length || only.includes(s.id)));
  for (const scene of selected) {
    check(typeof scene.id === 'string' && /^[A-Za-z0-9_-]+$/.test(scene.id) && !ids.has(scene.id), 'Use unique scene IDs.');
    const path = mediaPath(root,scene.audio);
    check(!paths.has(path), 'Two scenes target the same voice filename.');
    ids.add(scene.id); paths.add(path);
  }
  check(selected.length && only.every(id=>ids.has(id)), 'No narrated scene or an unknown scene ID was selected.');
  for (const scene of selected) await generate(scene, root);
}
main().catch(error => {
  console.error(error instanceof LessonError ? error.message : 'Voice generation failed. Check local media, configuration, connectivity and the current provider documentation.');
  process.exitCode = 1;
});
