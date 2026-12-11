import { useEffect, useState } from 'react';

// Shows an item picture. If there is no address, or the address does not load
// (wrong link, deleted file, placeholder like example.com), the `fallback` is shown instead.
export default function ItemImage({ src, alt = '', fallback = null }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return fallback;
  return <img src={src} alt={alt} referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}
