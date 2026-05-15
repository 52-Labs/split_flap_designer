// gif.js ships its worker as a separate file; we hand Vite the URL via ?url
// so it gets fingerprinted and served correctly in dev and build.
import workerUrl from 'gif.js/dist/gif.worker.js?url';
export default workerUrl;
