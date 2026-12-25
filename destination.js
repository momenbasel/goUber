const decimalPair = /^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/;
const dmsPair = /^(\d+)°\s*(\d+)['′’]\s*(\d+(?:\.\d+)?)["″”]\s*([NS])\s*,?\s*(\d+)°\s*(\d+)['′’]\s*(\d+(?:\.\d+)?)["″”]\s*([EW])$/i;

function coordinates(value) {
  const match = decimalPair.exec(value.trim());
  if (match) return [Number(match[1]), Number(match[2])];
  const dms = dmsPair.exec(value.trim());
  if (!dms) return null;
  const degrees = (offset) => {
    const minutes = Number(dms[offset + 1]);
    const seconds = Number(dms[offset + 2]);
    if (minutes >= 60 || seconds >= 60) throw new Error('Minutes and seconds must each be below 60.');
    const sign = /[SW]/i.test(dms[offset + 3]) ? -1 : 1;
    return sign * (Number(dms[offset]) + minutes / 60 + seconds / 3600);
  };
  return [degrees(1), degrees(5)];
}

function decode(value) {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    throw new Error('This link is incomplete. Copy it again from Maps.');
  }
}

function parseDestination(input) {
  const value = input.trim();
  if (!value) throw new Error('Enter a Google Maps link or a coordinate pair.');
  const short = /^(.*?)\s*(?:https?:\/\/)?(?:maps\.app\.goo\.gl|goo\.gl\/maps)\/\S+$/i.exec(value);
  let point = coordinates(short ? short[1] : value);
  let address = '';
  let camera = false;

  if (short && !point) {
    throw new Error('Open the short link in Maps, then copy the pin coordinates or the full link.');
  }
  if (!point) {
    const url = /^(?:https?:\/\/)?(?:(?:www\.)?google\.com\/maps(?=\/|\?|$)|maps\.google\.com(?=\/|\?|$))([^?#]*)(?:\?([^#]*))?(?:#.*)?$/i.exec(value);
    if (!url) throw new Error('Paste a full Google Maps link or coordinates like 30.0444, 31.2357.');
    const path = decode(url[1]);
    const pin = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)(?=!|\/|$)/.exec(path);
    const place = /\/place\/([^/]+)/.exec(path);
    const query = (url[2] || '').split('&');
    const parameter = (name) => {
      const pair = query.find((part) => part.startsWith(name + '='));
      return pair ? decode(pair.slice(name.length + 1)) : '';
    };
    const destination = parameter('destination') || parameter('query') || parameter('q');
    if (destination) {
      point = coordinates(destination);
    } else if (pin) {
      point = [Number(pin[1]), Number(pin[2])];
    } else {
      point = coordinates(place ? place[1] : '') || coordinates(parameter('ll'));
      if (!point) {
        const center = /\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?=,|\/|$)/.exec(path);
        if (center) {
          point = [Number(center[1]), Number(center[2])];
          camera = true;
        }
      }
    }
    if (!point) throw new Error('This link has no destination coordinates. Copy the pin coordinates from Maps.');
    if (place && !destination && !coordinates(place[1])) address = place[1];
  }

  const [latitude, longitude] = point;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new Error('Latitude must be within ±90 and longitude within ±180.');
  }
  return { latitude, longitude, address, camera };
}

function uberUrl({ latitude, longitude, address }) {
  const base = 'https://m.uber.com/ul/?action=setPickup&pickup=my_location';
  const point = '&dropoff[latitude]=' + latitude + '&dropoff[longitude]=' + longitude;
  return base + point + (address ? '&dropoff[formatted_address]=' + encodeURIComponent(address) : '');
}

module.exports = { parseDestination, uberUrl };
