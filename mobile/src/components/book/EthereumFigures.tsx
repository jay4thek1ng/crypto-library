import { G, Line, Path, Polyline, Text as SvgText } from 'react-native-svg';
import { Arrow, Box, Label, MONO, type FigureColors } from './svg-kit';

/*
 * Clean redraws of the six diagrams in the Ethereum whitepaper (ethereum.org edition).
 * Every label and value is the one printed in the original image; wide diagrams are
 * re-flowed top-to-bottom for a phone column. viewBoxes are 360 wide; heights match
 * FIGURE_ASPECT in src/books/figure-sizes.ts.
 */

const GREEN = '#2E9E4F';
const BLUE = '#3D55D6';
const RED = '#D93A3A';
const PINK = '#D9627A';
const SKY = '#2B9CC8';
const SAND = '#B8913E';

function Panel({ x, y, w, h, title, c }: { x: number; y: number; w: number; h: number; title: string; c: FigureColors }) {
  return (
    <G>
      <Box x={x} y={y} w={w} h={h} c={c} tone="box2" r={8} />
      <Label x={x + 10} y={y + 15} lines={title} c={c} size={14} anchor="start" color={c.accent} weight="600" />
    </G>
  );
}

function Grid({ x, y, items, c, cols = 2, w = 160, h = 22, gap = 8 }: { x: number; y: number; items: string[]; c: FigureColors; cols?: number; w?: number; h?: number; gap?: number }) {
  return (
    <G>
      {items.map((t, i) => (
        <Box key={t + i} x={x + (i % cols) * (w + gap)} y={y + Math.floor(i / cols) * (h + 6)} w={w} h={h} c={c} label={t} mono size={10.5} r={4} />
      ))}
    </G>
  );
}

export function UtxoTransition({ c }: { c: FigureColors }) {
  return (
    <G>
      <Panel x={4} y={4} w={352} h={112} title="State" c={c} />
      <Grid x={16} y={30} c={c} items={['14c5f8ba:0', '7b53ab84:1', '3ce6f712:2', '892bb91f:0', '4ad59065:0']} />
      <Arrow x1={180} y1={118} x2={180} y2={140} c={c} color={c.muted} />
      <Panel x={4} y={142} w={352} h={150} title="Transaction" c={c} />
      <Label x={16} y={172} lines="Spend:" c={c} size={10} anchor="start" />
      <Grid x={16} y={180} c={c} cols={1} w={150} items={['7b53ab84:1', '3ce6f712:2']} />
      <Label x={190} y={172} lines="Sig:" c={c} size={10} anchor="start" />
      <Box x={190} y={180} w={154} h={22} c={c} label="304525bf6785edcd79ed090c" mono size={8.6} r={4} />
      <Box x={190} y={208} w={154} h={22} c={c} label="30464dd4afcb1c2e651030ea" mono size={8.6} r={4} />
      <Label x={16} y={246} lines="Create:" c={c} size={10} anchor="start" />
      <Grid x={16} y={254} c={c} cols={3} w={104} gap={8} items={['bb75a980:0', 'bb75a980:1', 'bb75a980:2']} />
      <Arrow x1={180} y1={294} x2={180} y2={316} c={c} color={c.muted} />
      <Panel x={4} y={318} w={352} h={112} title="State’" c={c} />
      <Grid x={16} y={344} c={c} items={['14c5f8ba:0', '892bb91f:0', '4ad59065:0', 'bb75a980:0', 'bb75a980:1', 'bb75a980:2']} />
    </G>
  );
}

export function Blocks({ c }: { c: FigureColors }) {
  const blocks = [
    { n: '5624', time: '135762214', nonce: '581512551', prev: '0fc8125b6ed4' },
    { n: '5625', time: '135762858', nonce: '653312362', prev: '85cb1976c171' },
    { n: '5626', time: '135763321', nonce: '2092352335', prev: '8ef2752b7bc3' },
  ];
  return (
    <G>
      {blocks.map((b, i) => {
        const y = 18 + i * 124;
        return (
          <G key={b.n}>
            <Panel x={40} y={y} w={280} h={104} title={`Block ${b.n}`} c={c} />
            <Box x={52} y={y + 30} w={124} h={22} c={c} label={`Time: ${b.time}`} size={9.5} r={4} />
            <Box x={184} y={y + 30} w={124} h={22} c={c} label={`Nonce: ${b.nonce}`} size={9.5} r={4} />
            <Box x={52} y={y + 58} w={256} h={18} c={c} label={`Prevhash: ${b.prev}`} size={9.5} r={4} />
            <Box x={110} y={y + 80} w={140} h={18} c={c} label="< Transactions >" size={9.5} r={4} />
            <Path d={`M 320 ${y + 6} Q 336 ${y + 6} 336 ${y + 30} L 336 ${y + 98} Q 336 ${y + 114} 180 ${y + 114}`} stroke={c.muted} strokeWidth={1.3} fill="none" />
            <Arrow x1={180} y1={y + 114} x2={180} y2={y + 124} c={c} color={c.muted} head={6} />
          </G>
        );
      })}
      <Arrow x1={180} y1={2} x2={180} y2={18} c={c} color={c.muted} head={6} />
    </G>
  );
}

type NodeStyle = 'path' | 'sib' | 'grey' | 'faint' | 'bad';

function TreeNode({ x, y, t, s, c, w = 38, h = 18 }: { x: number; y: number; t: string; s: NodeStyle; c: FigureColors; w?: number; h?: number }) {
  const tint = s === 'path' ? GREEN : s === 'sib' ? BLUE : s === 'bad' ? RED : undefined;
  return <Box x={x - w / 2} y={y - h / 2} w={w} h={h} c={c} label={t} mono size={10} r={2} tint={tint} tone={s === 'faint' ? 'none' : 'box'} faint={s === 'faint'} labelColor={s === 'bad' ? RED : undefined} />;
}

function Tree({ ox, c, tampered }: { ox: number; c: FigureColors; tampered: boolean }) {
  const X = (x: number) => ox + x;
  const st = (normal: NodeStyle, alt: NodeStyle): NodeStyle => (tampered ? alt : normal);
  const edges: [number, number, number, number][] = [
    [88, 22, 62, 62], [88, 22, 128, 62], [62, 62, 30, 102], [62, 62, 88, 102],
    [88, 102, 62, 142], [88, 102, 122, 142], [62, 142, 34, 182], [62, 142, 88, 182], [88, 182, 88, 214],
  ];
  const dots: [number, number][] = [[128, 74], [30, 114], [122, 154]];
  return (
    <G>
      <Box x={X(10)} y={6} w={156} h={34} c={c} tone="none" r={6} faint />
      {edges.map(([a, b, d, e], i) => <Line key={i} x1={X(a)} y1={b} x2={X(d)} y2={e} stroke={c.muted} strokeWidth={1} />)}
      {dots.map(([x, y], i) => (
        <G key={i}>
          <Line x1={X(x)} y1={y} x2={X(x - 12)} y2={y + 14} stroke={c.muted} strokeOpacity={0.6} />
          <Line x1={X(x)} y1={y} x2={X(x + 12)} y2={y + 14} stroke={c.muted} strokeOpacity={0.6} />
          <Label x={X(x)} y={y + 20} lines="..." c={c} size={10} color={c.muted} />
        </G>
      ))}
      <TreeNode x={X(88)} y={22} t="2f9c" s={st('path', 'grey')} c={c} />
      <TreeNode x={X(62)} y={62} t="48a5" s={st('path', 'grey')} c={c} />
      <TreeNode x={X(128)} y={62} t="d063" s={st('sib', 'faint')} c={c} />
      <TreeNode x={X(30)} y={102} t="1328" s={st('sib', 'faint')} c={c} />
      <TreeNode x={X(88)} y={102} t="d8ca" s={st('path', 'grey')} c={c} />
      <TreeNode x={X(62)} y={142} t={tampered ? '94bc' : 'e74b'} s={st('path', 'bad')} c={c} />
      <TreeNode x={X(122)} y={142} t="a8b5" s={st('sib', 'faint')} c={c} />
      <TreeNode x={X(34)} y={182} t="d187" s={st('sib', 'faint')} c={c} />
      <TreeNode x={X(88)} y={182} t={tampered ? '4a2f' : '12c5'} s={st('path', 'bad')} c={c} />
      <Box x={X(60)} y={214} w={56} h={34} c={c} tint={tampered ? RED : BLUE} r={2} />
      <Label x={X(88)} y={223} lines={tampered ? 'Alice -> Eve' : 'Alice -> Bob'} c={c} size={7.5} mono color={tampered ? RED : undefined} />
      <Label x={X(88)} y={238} lines="20 BTC" c={c} size={10.5} mono color={tampered ? RED : undefined} />
    </G>
  );
}

export function Spv({ c }: { c: FigureColors }) {
  return (
    <G>
      <Tree ox={0} c={c} tampered={false} />
      <Tree ox={182} c={c} tampered />
      <Path d="M 252 150 C 262 186 330 190 280 110" stroke="#E8782C" strokeWidth={1.3} fill="none" />
      <Arrow x1={281} y1={118} x2={278} y2={111} c={c} color="#E8782C" head={6} />
      <SvgText x={318} y={196} fontSize={8.5} fontFamily={MONO} fill={RED} textAnchor="middle">ERROR:</SvgText>
      <SvgText x={318} y={207} fontSize={8.5} fontFamily={MONO} fill={RED} textAnchor="middle">hash(94bc+a8b5)</SvgText>
      <SvgText x={318} y={218} fontSize={8.5} fontFamily={MONO} fill={RED} textAnchor="middle">!= d8ca</SvgText>
    </G>
  );
}

function Account({ x, y, w, addr, bal, lines, store, c }: { x: number; y: number; w: number; addr: string; bal: string; lines?: string[]; store?: string; c: FigureColors }) {
  const h = 34 + (lines ? lines.length * 10 + 6 : 0) + (store ? 16 : 0);
  return (
    <G>
      <Box x={x} y={y} w={w} h={h} c={c} r={4} />
      <Label x={x + 8} y={y + 11} lines={`${addr}:`} c={c} size={10} mono anchor="start" />
      <Label x={x + 8} y={y + 25} lines={`- ${bal}`} c={c} size={10} mono anchor="start" />
      {lines?.map((l, i) => <Label key={i} x={x + 8} y={y + 40 + i * 10} lines={l} c={c} size={7.6} mono anchor="start" color={c.muted} />)}
      {store ? <Label x={x + 8} y={y + h - 9} lines={store} c={c} size={9.5} mono anchor="start" /> : null}
    </G>
  );
}

export const accountHeight = (lines?: string[], store?: string) => 34 + (lines ? lines.length * 10 + 6 : 0) + (store ? 16 : 0);

function EthState({ y, title, c, after }: { y: number; title: string; c: FigureColors; after: boolean }) {
  const reg = ['if !contract.storage[tx.data[0]]:', '  contract.storage[tx.data[0]] = tx.data[1]'];
  const split = ['send(tx.value / 3, contract.storage[0])', 'send(tx.value / 3, contract.storage[1])', 'send(tx.value / 3, contract.storage[2])'];
  const rows = [
    { addr: '14c5f8ba', bal: after ? '1014 eth' : '1024 eth' },
    { addr: 'bb75a980', bal: after ? '5212 eth' : '5202 eth', lines: reg, store: after ? '[0, 235235, CHARLIE, ALICE ...' : '[0, 235235, 0, ALICE ...' },
    { addr: '892bf92f', bal: '0 eth', lines: split, store: '[ALICE, BOB, CHARLIE]' },
    { addr: '4096ad65', bal: '77 eth' },
  ];
  let yy = y + 28;
  return (
    <G>
      <Panel x={4} y={y} w={352} h={rows.reduce((h, r) => h + accountHeight(r.lines, r.store) + 6, 34)} title={title} c={c} />
      {rows.map((r) => {
        const el = <Account key={r.addr} x={14} y={yy} w={332} {...r} c={c} />;
        yy += accountHeight(r.lines, r.store) + 6;
        return el;
      })}
    </G>
  );
}

export function EtherTransition({ c }: { c: FigureColors }) {
  const stateH = 34 + [accountHeight(), accountHeight(['', ''], 'x'), accountHeight(['', '', ''], 'x'), accountHeight()].reduce((a, b) => a + b + 6, 0);
  const txY = stateH + 26;
  const fields: [string, string][] = [['From:', '14c5f8ba'], ['To:', 'bb75a980'], ['Value:', '10'], ['Data:', '2, CHARLIE'], ['Sig:', '30452fdedb3d f7959f2ceb8a1']];
  return (
    <G>
      <EthState y={4} title="State" c={c} after={false} />
      <Arrow x1={180} y1={stateH + 6} x2={180} y2={txY} c={c} color={c.muted} />
      <Box x={40} y={txY} w={280} h={92} c={c} tone="box2" r={8} />
      <Label x={180} y={txY + 14} lines="Transaction" c={c} size={13} color={c.accent} weight="600" />
      {fields.map(([k, v], i) => (
        <G key={k}>
          <Label x={58} y={txY + 32 + i * 13} lines={k} c={c} size={9.5} mono anchor="start" />
          <Label x={110} y={txY + 32 + i * 13} lines={v} c={c} size={9.5} mono anchor="start" />
        </G>
      ))}
      <Arrow x1={180} y1={txY + 92} x2={180} y2={txY + 114} c={c} color={c.muted} />
      <EthState y={txY + 116} title="State’" c={c} after />
    </G>
  );
}

export function ApplyBlock({ c }: { c: FigureColors }) {
  const S = (x: number, y: number, t: string, w = 40) => <Box x={x} y={y} w={w} h={28} c={c} label={t} mono size={11} tint={SAND} r={3} />;
  const A = (x: number, y: number, tx: string) => (
    <G>
      <Box x={x} y={y - 46} w={48} h={26} c={c} label={tx} mono size={tx.length > 5 ? 9 : 11} tint={PINK} r={3} />
      <Arrow x1={x + 24} y1={y - 20} x2={x + 24} y2={y} c={c} color={c.muted} head={6} />
      <Box x={x} y={y} w={48} h={28} c={c} label="APPLY" mono size={9} tint={SKY} r={3} />
    </G>
  );
  const r1 = 60;
  const r2 = 168;
  return (
    <G>
      {S(4, r1, 'S[0]')}
      <Arrow x1={44} y1={r1 + 14} x2={58} y2={r1 + 14} c={c} color={c.muted} head={6} />
      {A(58, r1, 'Tx[0]')}
      <Arrow x1={106} y1={r1 + 14} x2={120} y2={r1 + 14} c={c} color={c.muted} head={6} />
      {S(120, r1, 'S[1]')}
      <Arrow x1={160} y1={r1 + 14} x2={174} y2={r1 + 14} c={c} color={c.muted} head={6} />
      {A(174, r1, 'Tx[1]')}
      <Arrow x1={222} y1={r1 + 14} x2={236} y2={r1 + 14} c={c} color={c.muted} head={6} />
      {S(236, r1, 'S[2]')}
      <Arrow x1={276} y1={r1 + 14} x2={300} y2={r1 + 14} c={c} color={c.muted} head={6} />
      <Label x={330} y={r1 + 12} lines="..." c={c} size={14} color={c.muted} />
      <Label x={20} y={r2 + 12} lines="..." c={c} size={14} color={c.muted} />
      <Arrow x1={38} y1={r2 + 14} x2={54} y2={r2 + 14} c={c} color={c.muted} head={6} />
      {A(54, r2, 'Tx[n-1]')}
      <Arrow x1={102} y1={r2 + 14} x2={116} y2={r2 + 14} c={c} color={c.muted} head={6} />
      {S(116, r2, 'S[n]')}
      <Arrow x1={156} y1={r2 + 14} x2={170} y2={r2 + 14} c={c} color={c.muted} head={6} />
      <Box x={170} y={r2 - 6} w={64} h={40} c={c} label={['PAY', 'BLOCK', 'REWARD']} mono size={8.5} tint={GREEN} r={3} />
      <Arrow x1={234} y1={r2 + 14} x2={250} y2={r2 + 14} c={c} color={c.muted} head={6} />
      {S(250, r2, 'S_FINAL', 64)}
    </G>
  );
}

// Curve traced from the original chart image (years, percent).
const INFLATION: [number, number][] = [[0.37, 57.82], [0.68, 51.62], [1.0, 44.37], [1.32, 37.75], [1.63, 33.59], [1.95, 30.42], [2.26, 27.89], [2.58, 25.7], [2.89, 23.8], [3.21, 22.18], [3.53, 20.77], [3.84, 19.51], [4.16, 18.31], [4.47, 17.25], [4.79, 16.34], [5.11, 15.49], [5.42, 14.72], [5.74, 14.01], [6.05, 13.38], [6.37, 12.82], [6.68, 12.25], [7.0, 11.76], [7.32, 11.34], [7.63, 10.92], [7.95, 10.49], [8.26, 10.14], [9.53, 8.87], [10.79, 7.96], [12.05, 7.25], [13.32, 6.69], [14.58, 6.2], [15.84, 5.77], [17.11, 13.34], [18.37, 5.14], [19.63, 4.86], [20.89, 4.65], [22.16, 4.37], [23.42, 4.23], [24.68, 4.01], [25.95, 3.87], [27.21, 3.73], [28.47, 3.59], [29.74, 3.45], [31.0, 3.31], [32.26, 3.24], [33.53, 3.1], [34.79, 2.96], [36.05, 2.89], [37.32, 2.82], [38.58, 2.75], [39.84, 2.68], [41.11, 2.54], [42.37, 2.54], [43.63, 2.39], [44.89, 2.39], [46.16, 2.32], [47.42, 2.25], [48.68, 2.18], [49.95, 2.11], [51.21, 2.11], [52.47, 2.04], [53.74, 1.97], [55.0, 1.97], [56.26, 1.9], [57.53, 1.83], [58.79, 1.83], [60.05, 1.83], [61.32, 1.76], [62.58, 1.69], [63.84, 1.69], [65.11, 1.69], [66.37, 1.69], [67.63, 1.62], [68.89, 1.62], [70.16, 1.55], [71.42, 1.55], [72.68, 1.55], [73.95, 1.55], [75.21, 1.48], [76.47, 1.48], [77.74, 1.48], [79.0, 1.41], [80.26, 1.41], [81.53, 1.41], [82.79, 1.41], [84.05, 1.41], [85.32, 1.41], [86.58, 1.41], [87.84, 1.41], [89.11, 1.41], [90.37, 1.34], [91.63, 1.34], [92.89, 1.34], [94.16, 1.34], [95.42, 1.34], [96.68, 1.34], [97.95, 1.34], [99.21, 1.34], [100.47, 1.34]];

export function Inflation({ c }: { c: FigureColors }) {
  const x0 = 34;
  const x1 = 352;
  const y0 = 196;
  const y1 = 36;
  const X = (t: number) => x0 + (t / 100) * (x1 - x0);
  const Y = (p: number) => y0 - (p / 60) * (y0 - y1);
  const xt = Array.from({ length: 16 }, (_, i) => (i + 1) * 6);
  return (
    <G>
      <Label x={193} y={16} lines="Long-Term Inflation Rate (percent)" c={c} size={13} color={c.accent} weight="600" />
      <Box x={x0} y={y1} w={x1 - x0} h={y0 - y1} c={c} tone="box" r={0} />
      {[0, 10, 20, 30, 40, 50, 60].map((p) => (
        <G key={p}>
          <Line x1={x0} y1={Y(p)} x2={x1} y2={Y(p)} stroke={c.muted} strokeOpacity={0.25} />
          <Label x={x0 - 5} y={Y(p)} lines={String(p)} c={c} size={8.5} anchor="end" color={c.muted} />
        </G>
      ))}
      {xt.map((t) => (
        <G key={t}>
          <Line x1={X(t)} y1={y1} x2={X(t)} y2={y0} stroke={c.muted} strokeOpacity={0.18} />
          {t % 12 === 0 ? <Label x={X(t)} y={y0 + 10} lines={String(t)} c={c} size={8.5} color={c.muted} /> : null}
        </G>
      ))}
      <Polyline points={INFLATION.filter(([t]) => t <= 100).map(([t, p]) => `${X(t).toFixed(1)},${Y(p).toFixed(1)}`).join(' ')} fill="none" stroke="#F07A2A" strokeWidth={2.4} strokeLinejoin="round" />
    </G>
  );
}
