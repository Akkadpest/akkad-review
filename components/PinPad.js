'use client';
export default function PinPad({ value, onChange, dark }) {
  const press = k => {
    if (k === '⌫') onChange(value.slice(0, -1));
    else if (k && value.length < 4) onChange(value + k);
  };
  return (
    <>
      <div className="pinrow" aria-label={`${value.length} of 4 digits`}>
        {[0, 1, 2, 3].map(i => <span key={i} className={i < value.length ? 'f' : ''} />)}
      </div>
      <div className={'pad' + (dark ? ' dark' : '')}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
          k ? <button key={i} type="button" onClick={() => press(k)} aria-label={k === '⌫' ? 'Delete' : k}>{k}</button> : <span key={i} />)}
      </div>
    </>
  );
}
