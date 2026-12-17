const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: false,
};
export function SearchIcon(props) {
    return (<svg {...common} {...props}>
      <circle cx="11" cy="11" r="7"/>
      <path d="m20 20-4-4"/>
    </svg>);
}
export function ServerIcon(props) {
    return (<svg {...common} {...props}>
      <rect x="3" y="4" width="18" height="7" rx="2"/>
      <rect x="3" y="13" width="18" height="7" rx="2"/>
      <path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>
    </svg>);
}
export function SettingsIcon(props) {
    return (<svg {...common} {...props}>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10"/>
      <circle cx="16" cy="7" r="2"/>
      <circle cx="8" cy="17" r="2"/>
    </svg>);
}
export function ArrowRightIcon(props) {
    return (<svg {...common} {...props}>
      <path d="M5 12h14M13 6l6 6-6 6"/>
    </svg>);
}
export function LightbulbIcon(props) {
    return (<svg {...common} {...props}>
      <path d="M9 18h6M10 22h4M8.2 14.8a7 7 0 1 1 7.6 0c-.6.5-.8 1.2-.8 2.2H9c0-1-.2-1.7-.8-2.2Z"/>
      <path d="M12 6v4"/>
    </svg>);
}
export function CheckIcon(props) {
    return (<svg {...common} {...props}>
      <path d="m5 12 4.5 4.5L19 7"/>
    </svg>);
}
export function CloseIcon(props) {
    return (<svg {...common} {...props}>
      <path d="M6 6l12 12M18 6 6 18"/>
    </svg>);
}
export function RefreshIcon(props) {
    return (<svg {...common} {...props}>
      <path d="M20 11a8 8 0 0 0-14.5-4L4 9"/>
      <path d="M4 4v5h5M4 13a8 8 0 0 0 14.5 4L20 15"/>
      <path d="M20 20v-5h-5"/>
    </svg>);
}
export function LockIcon(props) {
    return (<svg {...common} {...props}>
      <rect x="5" y="10" width="14" height="11" rx="2"/>
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>
    </svg>);
}
export function BookIcon(props) {
    return (<svg {...common} {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z"/>
      <path d="M4 5.5v16M8 7h8M8 11h6"/>
    </svg>);
}
export function AlertIcon(props) {
    return (<svg {...common} {...props}>
      <circle cx="12" cy="12" r="9"/>
      <path d="M12 7.5v5.5M12 16.5h.01"/>
    </svg>);
}
export function TubeIcon(props) {
    return (<svg {...common} {...props}>
      <path d="M9 3h6M10 3v6l-5 8.5A2.4 2.4 0 0 0 7 21h10a2.4 2.4 0 0 0 2-3.5L14 9V3"/>
      <path d="M7.5 15h9"/>
    </svg>);
}
