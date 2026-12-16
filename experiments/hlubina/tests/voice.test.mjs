import test from 'node:test';
import assert from 'node:assert/strict';
import { add, calls, miss, record, sample, scoreLine, staff } from '../src/voice.js';

const screens = [[320,568], [390,844], [768,1024], [844,390], [1366,768], [2560,1440]];

test('all calls are playable on a small phone, in landscape and on desktop', () => {
  for (const [w,h] of screens) for (const call of calls) {
    const grid = staff(call, w, h);
    const stroke = [];
    for (const [x,y] of grid.points) {
      assert.ok(x > 0 && x < w && y > 0 && y < h);
      add(stroke, grid.fraction(x), grid.pitch(y));
    }
    assert.equal(miss(stroke, grid), -1);
    // Fewer samples on a fast pass should still cross the correct lights.
    assert.equal(miss(scoreLine(call.notes), grid), -1);
    stroke.pop();
    assert.equal(miss(stroke, grid), call.notes.length - 1);
  }
});

test('both directions reject a flat answer and report the first missed light', () => {
  for (const [w,h] of screens) for (const call of calls.filter(c => !c.free)) {
    const grid = staff(call,w,h);
    assert.equal(miss([],grid),0);
    const pitch=call.notes[0];
    assert.equal(miss([[0,pitch],[1,pitch]],grid),1);
    const off = scoreLine(call.notes);
    off[2][1] = off[2][1] < 2 ? 4 : 0;
    assert.equal(miss(off,grid),2);
  }
});

test('backtracking erases only the part after the pencil', () => {
  const stroke = [[0,2],[.24,3],[.58,2],[.88,0]];
  add(stroke,.46,4);
  add(stroke,.46,1);
  assert.deepEqual(stroke,[[0,2],[.24,3],[.46,1]]);
  assert.ok(Math.abs(sample(stroke,.35)-2)<1e-10);
  add(stroke,1,0);
  assert.equal(sample(stroke,1),0);
});

test('the last call accepts different compositions, but requires crossing the current', () => {
  const grid=staff(calls.at(-1),1366,768);
  const a=[[0,2],[.25,4],[.5,0],[.75,4],[1,1]];
  const b=[[0,2],[.25,0],[.5,3],[.75,0],[1,4]];
  for(const song of [a,b]) {
    assert.equal(miss(song,grid),-1);
    assert.notEqual(miss(song.slice(0,-1),grid),-1);
    const recorded=record(song);
    assert.equal(recorded.length,81);
    for(const [t,p] of song) assert.equal(sample(recorded,t),p);
  }
  assert.notDeepEqual(record(a),record(b));
});

test('ornaments inside two stars make it into the actual recording', () => {
  const c=calls[0], grid=staff(c,1366,768);
  const line=scoreLine(c.notes), stroke=[line[0],[.1,0],[.225,3.8],...line.slice(1)];
  assert.equal(miss(stroke,grid),-1);
  assert.notDeepEqual(record(stroke),record(line));
  assert.equal(sample(record(stroke),.1),0);
});
