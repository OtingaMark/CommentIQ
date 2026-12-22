import React, { useState } from 'react';
import { copyDraft } from './workspace.js';

export default function Draft({ initial = '', label }) {
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState('');
  const [copying, setCopying] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  if (discarded) return <button onClick={() => setDiscarded(false)}>Write another draft</button>;

  async function copy() {
    setCopying(true);
    const message = await copyDraft(text, navigator.clipboard);
    setStatus(message);
    setCopying(false);
  }

  return <div className="draft">
    <label>{label}
      <textarea rows={3} value={text} readOnly={copying} onChange={e => {
        setText(e.target.value);
        setStatus('');
      }}/>
    </label>
    <small>Draft only. Closing this view clears your edits.</small>
    <button disabled={copying || !text.trim()} onClick={copy}>Copy draft</button>
    <button disabled={copying} onClick={() => {
      setText(''); setStatus(''); setDiscarded(true);
    }}>Discard draft</button>
    <span role="status">{status}</span>
  </div>;
}
