import { useState } from 'react';

const SIZE_CLASS = {
  header: 'h-10 w-auto sm:h-11',
  footer: 'h-16 w-auto',
  auth: 'h-20 w-auto sm:h-24',
};

export default function BrandLogo({
  size = 'header',
  className = '',
  src = '/buygaram_logo.png',
  alt = 'Buy Garam',
}) {
  const [broken, setBroken] = useState(false);
  const logoSize = SIZE_CLASS[size] || SIZE_CLASS.header;

  if (broken || !src) {
    return (
      <span className={`font-display text-3xl font-extrabold text-text-primary tracking-wider ${className}`}>
        BUY<span className="text-action-primary">GARAM</span>
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setBroken(true)}
      className={`${logoSize} object-contain select-none ${className}`}
      loading="eager"
      decoding="async"
    />
  );
}
