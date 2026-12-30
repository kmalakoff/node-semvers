import type { Version } from '../types.ts';
import { major, minor } from './key-functions.ts';
import { even, odd } from './line-functions.ts';

export interface RangeFilters {
  lts: boolean;
  key: ((v: Version) => string) | undefined;
  line: ((v: Version) => boolean) | undefined;
}

const KEYS: { [token: string]: ((v: Version) => string) | undefined } = { major, minor, patch: undefined };

export default function parseRange(range: string | undefined): RangeFilters {
  const filters: RangeFilters = { lts: false, key: undefined, line: undefined };
  if (!range || !range.trim()) return filters;

  let grouping = '';
  let parity = '';
  const tokens = range.split(',');
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index].trim();
    if (token === 'lts') filters.lts = true;
    else if (token === 'major' || token === 'minor' || token === 'patch') {
      if (grouping && grouping !== token) throw new Error(`Range cannot combine '${grouping}' and '${token}'`);
      grouping = token;
      filters.key = KEYS[token];
    } else if (token === 'even' || token === 'odd') {
      if (parity && parity !== token) throw new Error("Range cannot combine 'even' and 'odd'");
      parity = token;
      filters.line = token === 'even' ? even : odd;
    } else throw new Error(`Unknown range token '${token}'. Use major, minor, patch, lts, even, odd`);
  }
  return filters;
}
