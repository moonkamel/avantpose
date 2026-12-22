import base from './vitest.config.ts';
export default { ...base, test: { include: ['tests/reel/*.reel.ts'] } };
