import test from 'node:test';
import assert from 'node:assert/strict';
import { BEATS, DURATION, CODA, LENGTH, Ride, civilTime, notesAt, station, places } from '../src/score.js';

test('clock spans one day trip from 06:00 to midnight',()=>{
  assert.equal(civilTime(0),'06:00');
  assert.equal(civilTime(1/3),'12:00');
  assert.equal(civilTime(1),'00:00');
  for(const [s,name] of places) assert.equal(station((s+.0001)/LENGTH),name);
});

test('one coda, replay and a stable terminal state at each frame rate',()=>{
  for(const rate of [6,15,30,60,144]) {
    const ride=new Ride();
    ride.advance(10);
    assert.equal(ride.position,0);
    ride.start();
    let n=0;
    while(ride.phase==='playing'&&n<1e5) {ride.advance(1/rate);n++;}
    assert.ok(Math.abs(n/rate-DURATION)<=1.0001/rate);
    assert.equal(ride.position,1);
    assert.equal(ride.phase,'coda');
    ride.seek(0);
    assert.equal(ride.position,1);
    ride.advance(CODA);
    assert.equal(ride.phase,'done');
    ride.advance(9999);
    assert.equal(ride.phase,'done');
    ride.start();
    assert.equal(ride.position,0);
    assert.equal(ride.endTime,0);
    assert.equal(ride.phase,'playing');
  }
});

test('a scrub can reverse at the last pin, and pausing suspends the transport',()=>{
  const ride=new Ride();
  ride.start();
  ride.scrubbing=true;
  ride.seek(4);
  ride.advance(6);
  assert.equal(ride.phase,'playing');
  ride.seek(-1);
  assert.equal(ride.position,0);
  ride.seek(.91);
  ride.scrubbing=false;
  ride.paused=true;
  ride.advance(88);
  assert.equal(ride.position,.91);
  ride.paused=false;
  ride.advance(DURATION*.09);
  assert.equal(ride.phase,'coda');
});

test('the cylinder has legal pitches, intentional rests and a bounded polyphony',()=>{
  assert.equal(notesAt(-1).length,0);
  assert.equal(notesAt(BEATS).length,0);
  let rests=0;
  for(let i=0;i<BEATS;i++) {
    const notes=notesAt(i);
    if(!notes.length) rests++;
    assert.ok(notes.length<=4);
    for(const [pitch,voice] of notes) {
      assert.ok(Number.isInteger(pitch)&&pitch>=40&&pitch<=81);
      assert.ok(['bell','bass','pad','tick'].includes(voice));
    }
  }
  assert.ok(rests>0&&rests<32);
});
