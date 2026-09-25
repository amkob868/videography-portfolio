/** Small inline SVG icons. Decorative by default (aria-hidden); pass a title for meaning. */
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { title?: string };

function base(props: IconProps) {
  const { title, ...rest } = props;
  return {
    role: title ? 'img' : undefined,
    'aria-hidden': title ? undefined : true,
    focusable: false,
    ...rest,
  };
}

export function ArrowIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" {...base(props)}>
      {props.title ? <title>{props.title}</title> : null}
      <path
        d="M4 12h15M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" {...base(props)}>
      {props.title ? <title>{props.title}</title> : null}
      <path d="M7 4.5v15l12-7.5z" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" {...base(props)}>
      {props.title ? <title>{props.title}</title> : null}
      <path
        d="M5 5l14 14M19 5L5 19"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
