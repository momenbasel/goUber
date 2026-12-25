const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDestination, uberUrl } = require('./destination');

test('accepts raw coordinates including zero, boundaries and signed values', () => {
  assert.deepEqual(parseDestination(' 0, 0 '), { latitude: 0, longitude: 0, address: '', camera: false });
  assert.equal(parseDestination('+90,-180').longitude, -180);
  assert.equal(parseDestination('-12.5,+75.8').latitude, -12.5);
});

test('uses the place pin instead of the map center and encodes the label', () => {
  const place = parseDestination('https://www.google.com/maps/place/A+%26+B%23/@15.2,38.2,14z/data=!4m1!3d0!4d-50.7!16sfoo');
  assert.deepEqual(place, { latitude: 0, longitude: -50.7, address: 'A & B#', camera: false });
  const result = new URL(uberUrl(place));
  assert.equal(result.hostname, 'm.uber.com');
  assert.equal(result.searchParams.get('dropoff[formatted_address]'), 'A & B#');
  assert.equal(result.searchParams.get('dropoff[latitude]'), '0');
  assert.equal(result.searchParams.get('dropoff[longitude]'), '-50.7');
  assert.equal(result.searchParams.has('client_id'), false);
});

test('flags center-only links and handles manual pins, searches and directions', () => {
  assert.equal(parseDestination('https://google.com/maps/place/Foo/@20.5,-30,14z').camera, true);
  assert.equal(parseDestination('https://maps.google.com/?q=1%2C2').longitude, 2);
  assert.equal(parseDestination('https://www.google.com/maps/search/?api=1&query=1,2').latitude, 1);
  assert.equal(parseDestination('https://www.google.com/maps/dir/?origin=5,6&destination=3,7').longitude, 7);
  assert.equal(parseDestination('https://www.google.com/maps/place/4.2,6.1/@1,1,16z').longitude, 6.1);
});

test('handles DMS with hemisphere signs and pasted share text', () => {
  const point = parseDestination(`30°30′0″S 31°15'0.0"W https://maps.app.goo.gl/example`);
  assert.equal(point.latitude, -30.5);
  assert.equal(point.longitude, -31.25);
});

test('rejects invalid coordinates, malformed links, unrelated domains and opaque redirects', () => {
  for (const bad of ['', '91,0', '0,180.1', 'Infinity,0', '1,2 trailing', '1,2,3',
    'https://maps.app.goo.gl/example', 'https://x.example/google.com/maps/place/A/@20,30',
    'https://maps.google.com.example/?q=0,0', 'https://www.google.com/maps?q=%xy',
    'https://google.com/maps/dir/?origin=1,2&destination=Station', `90°60'1"N 5°0'0"E`]) {
    assert.throws(() => parseDestination(bad), bad);
  }
});
