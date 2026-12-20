import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';

export interface IconProps {
  color: string;
  size?: number;
}

const STROKE = 1.75;

export function DeckIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9.2 7.2V5.4c0-1 .8-1.8 1.8-1.8h7.4c1 0 1.8.8 1.8 1.8v8.4c0 1-.8 1.8-1.8 1.8h-1.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x="3.8"
        y="7.4"
        width="12.8"
        height="13"
        rx="1.8"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function OpenBookIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 6.7c-1.15-1.4-2.95-2.2-5.1-2.2H4.2v12.85h2.7c2.15 0 3.95.8 5.1 2.2 1.15-1.4 2.95-2.2 5.1-2.2h2.7V4.5h-2.7c-2.15 0-3.95.8-5.1 2.2Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path d="M12 6.7v12.85" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function TagIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9.2 4.8h8.2c1 0 1.8.8 1.8 1.8v10.8c0 1-.8 1.8-1.8 1.8H9.2L4.2 12 9.2 4.8Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx="10.6" cy="12" r="1.15" stroke={color} strokeWidth={STROKE} />
    </Svg>
  );
}

export function SearchIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="10.7" cy="10.7" r="5.45" stroke={color} strokeWidth={STROKE} />
      <Path d="M14.9 14.9 19.35 19.35" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function FilterIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.6 5.5h14.8L13.65 12.35v5.2l-3.3 1.9v-7.1L4.6 5.5Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ArrowLeftIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14.75 5.75 8.25 12l6.5 6.25"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ChevronDownIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.25 9.25 12 15l5.75-5.75"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArrowUpIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 18.5V6.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M6.75 11.25 12 6.25l5.25 5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function CheckIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.5 12.25 10 16.75 18.5 7.25"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PlusIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 6.25v11.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M6.25 12h11.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function NewCardIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x="3.1"
        y="2.9"
        width="10.8"
        height="14.4"
        rx="1.8"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <Path d="M18.95 13.55v8.3" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M14.8 17.7h8.3" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function NewDeckIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7.5 6.15V4.65c0-.85.68-1.52 1.52-1.52h6.15c.85 0 1.52.68 1.52 1.52v6.85c0 .85-.68 1.52-1.52 1.52h-1.15"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x="2.9"
        y="6.35"
        width="10.7"
        height="11.3"
        rx="1.8"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <Path d="M18.95 13.7v8.2" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M14.85 17.8h8.2" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function NewTagIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7.15 4.85h6.35c.9 0 1.6.7 1.6 1.6v8.7c0 .9-.7 1.6-1.6 1.6H7.15L3.35 11.4 7.15 4.85Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx="8.45" cy="11.4" r="1.05" stroke={color} strokeWidth={STROKE} />
      <Path d="M18.55 12.85v7.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M14.8 16.6h7.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function MinusIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M6.25 12h11.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function BulletListIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="5" cy="7" r="1.15" fill={color} />
      <Circle cx="5" cy="12" r="1.15" fill={color} />
      <Circle cx="5" cy="17" r="1.15" fill={color} />
      <Path d="M9.25 7H19" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M9.25 12H19" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M9.25 17H19" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function TrashIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5.2 7.4h13.6" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path
        d="M9.3 7.2V5.7c0-.7.5-1.2 1.2-1.2h3c.7 0 1.2.5 1.2 1.2v1.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.2 7.4 8.05 18.1c.08.85.8 1.5 1.65 1.5h4.6c.85 0 1.57-.65 1.65-1.5l.85-10.7"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M10.4 10.8v5.2" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M13.6 10.8v5.2" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function SunIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="3.35" stroke={color} strokeWidth={STROKE} />
      <Path d="M12 3.35v1.85" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M12 18.8v1.85" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M3.35 12h1.85" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M18.8 12h1.85" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M5.85 5.85 7.15 7.15" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M16.85 16.85 18.15 18.15" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M18.15 5.85 16.85 7.15" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M7.15 16.85 5.85 18.15" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function MoonIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14.55 4.7A7.7 7.7 0 1 0 19.2 15.15 6.25 6.25 0 0 1 14.55 4.7Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SystemThemeIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="7.35" stroke={color} strokeWidth={STROKE} />
      <Path d="M12 4.65v14.7" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M12 4.65a7.35 7.35 0 0 1 0 14.7Z" fill={color} />
    </Svg>
  );
}

export function UserIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8.15" r="3.15" stroke={color} strokeWidth={STROKE} />
      <Path
        d="M5.35 19.15c.85-3.15 3.35-4.85 6.65-4.85s5.8 1.7 6.65 4.85"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function FontSizeLetterIcon({
  color,
  size = 20,
  fontSize = 14,
}: IconProps & { fontSize?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <SvgText
        x="12"
        y="17.5"
        fill={color}
        fontSize={fontSize}
        fontWeight="700"
        textAnchor="middle">
        A
      </SvgText>
    </Svg>
  );
}

export function AlignLeftIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4.5 6.5h15" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M4.5 12h10" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M4.5 17.5h13" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function AlignCenterIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4.5 6.5h15" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M7 12h10" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M5.5 17.5h13" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function AlignRightIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4.5 6.5h15" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M9.5 12h10" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M6.5 17.5h13" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function AlignTopIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="5" y="3.4" width="14" height="17.2" rx="2" stroke={color} strokeWidth={STROKE} />
      <Path d="M8 7.2h8" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M8 10.4h5.2" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function AlignMiddleIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="5" y="3.4" width="14" height="17.2" rx="2" stroke={color} strokeWidth={STROKE} />
      <Path d="M8 10.4h8" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M8 13.6h5.2" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

export function CopyIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x="8.25"
        y="8.25"
        width="10.5"
        height="10.5"
        rx="2"
        stroke={color}
        strokeWidth={STROKE}
      />
      <Path
        d="M15.75 8.25V6.75A2.25 2.25 0 0 0 13.5 4.5h-6.75A2.25 2.25 0 0 0 4.5 6.75v6.75a2.25 2.25 0 0 0 2.25 2.25H8.25"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function DownloadIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 4.75v9.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path
        d="M8.25 11.25 12 15l3.75-3.75"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6.25 16.25v1.5c0 .97.78 1.75 1.75 1.75h8c.97 0 1.75-.78 1.75-1.75v-1.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PlugIcon({ color, size = 20, connected = false }: IconProps & { connected?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M8.5 3.75v4.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path d="M15.5 3.75v4.5" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path
        d="M6.75 8.25h10.5v3.1a5.25 5.25 0 0 1-5.25 5.25h0A5.25 5.25 0 0 1 6.75 11.35V8.25Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <Path
        d={connected ? 'M12 16.6v3.65' : 'M12 16.6v1.4M12 20.15v.6'}
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ShareIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 15.25V4.75" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path
        d="M8.25 8.25 12 4.5l3.75 3.75"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6.75 11.5v6.25c0 .97.78 1.75 1.75 1.75h7c.97 0 1.75-.78 1.75-1.75V11.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function GearIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={STROKE} />
      <Path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function EditSheetIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.1 4.6h8l3.15 3.05V19.3H6.1V4.6Z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path d="M14.05 4.75V7.65h3.05" stroke={color} strokeWidth={STROKE} strokeLinejoin="round" strokeLinecap="round" />
      <Path d="M11.4 20.9 14.34 18.9 19.56 12.35 17.92 11.04 12.7 17.59Z" fill={color} />
      <Circle cx="18.9" cy="11.5" r="1.3" fill={color} />
    </Svg>
  );
}
