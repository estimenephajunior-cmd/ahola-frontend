import { storeKv } from './kv-storage';

const randomSegment = () =>
  Math.random().toString(36).slice(2, 10);

const deviceFingerprint = async (value?: string | null) => {
  if (value !== undefined) {
    return await storeKv('device_fingerprint', value);
  }

  let existing = await storeKv('device_fingerprint');
  if (existing) {
    return existing;
  }

  existing = `duo-${Date.now().toString(36)}-${randomSegment()}${randomSegment()}`;
  await storeKv('device_fingerprint', existing);
  return existing;
};

export {
  deviceFingerprint,
};
