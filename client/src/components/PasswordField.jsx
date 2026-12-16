import React, { useState } from 'react';

export default function PasswordField({ label, inputClassName = '', ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block text-xs font-bold text-navy">
      {label}
      <span className="relative mt-2 block">
        <input
          {...inputProps}
          type={visible ? 'text' : 'password'}
          className={`w-full rounded-xl border border-navy/15 px-4 py-3 pr-16 text-sm font-normal ${inputClassName}`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-3 my-auto h-9 rounded-md px-2 text-xs font-semibold text-navy/60 hover:text-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </span>
    </label>
  );
}
