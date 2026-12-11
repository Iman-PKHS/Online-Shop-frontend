import { createRoot } from 'react-dom/client';

// Small popups with Persian buttons. They return a Promise, so the code that opens one can just `await` it.
function open(render) {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const close = (value) => {
      root.unmount();
      host.remove();
      resolve(value);
    };
    root.render(render(close));
  });
}

// await confirmDialog('...')  ->  true (تایید) or false (انصراف)
export const confirmDialog = (message) =>
  open((close) => (
    <div className="overlay">
      <div className="modal" role="dialog" aria-modal="true">
        <div style={{ whiteSpace: 'pre-wrap' }}>{message}</div>
        <div className="row">
          <button autoFocus onClick={() => close(true)}>
            تایید
          </button>
          <button onClick={() => close(false)}>انصراف</button>
        </div>
      </div>
    </div>
  ));

// await messageDialog('...')  ->  resolves when the user presses the button
export const messageDialog = (message) =>
  open((close) => (
    <div className="overlay">
      <div className="modal" role="dialog" aria-modal="true">
        <div style={{ whiteSpace: 'pre-wrap' }}>{message}</div>
        <div className="row">
          <button autoFocus onClick={() => close(true)}>
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  ));
