function GearNxtLogo({ size = 28, className = "", title = "GearNXT" }) {
  const id = `gnx-logo-${size}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <defs>
        <linearGradient
          id={`${id}-bg`}
          x1="10"
          y1="8"
          x2="38"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0a84ff" />
          <stop offset="1" stopColor="#0055c4" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill={`url(#${id}-bg)`} />
      <g transform="translate(24 24)" fill="#fff">
        <rect x="-1.35" y="-13.25" width="2.7" height="4.75" rx="0.6" />
        <rect
          x="-1.35"
          y="-13.25"
          width="2.7"
          height="4.75"
          rx="0.6"
          transform="rotate(45)"
        />
        <rect
          x="-1.35"
          y="-13.25"
          width="2.7"
          height="4.75"
          rx="0.6"
          transform="rotate(90)"
        />
        <rect
          x="-1.35"
          y="-13.25"
          width="2.7"
          height="4.75"
          rx="0.6"
          transform="rotate(135)"
        />
        <rect
          x="-1.35"
          y="-13.25"
          width="2.7"
          height="4.75"
          rx="0.6"
          transform="rotate(180)"
        />
        <rect
          x="-1.35"
          y="-13.25"
          width="2.7"
          height="4.75"
          rx="0.6"
          transform="rotate(225)"
        />
        <rect
          x="-1.35"
          y="-13.25"
          width="2.7"
          height="4.75"
          rx="0.6"
          transform="rotate(270)"
        />
        <rect
          x="-1.35"
          y="-13.25"
          width="2.7"
          height="4.75"
          rx="0.6"
          transform="rotate(315)"
        />
        <circle r="10.75" />
      </g>
      <circle cx="24" cy="24" r="7.15" fill={`url(#${id}-bg)`} />
      <path
        fill="#fff"
        d="M21.2 18.4 27.8 24l-6.6 5.6v-3.1h-3.4v-5h3.4z"
      />
    </svg>
  );
}

export default GearNxtLogo;
