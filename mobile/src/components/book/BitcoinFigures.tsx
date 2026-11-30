import { G, Line, Rect } from 'react-native-svg';
import { Arrow, Box, Label, PathArrow, Wall, type FigureColors } from './svg-kit';

/*
 * Clean redraws of the seven diagrams in the Bitcoin white paper.
 * Every label is the label printed in the original figure; layout is adapted to a phone column.
 * Each viewBox is 360 wide; heights match FIGURE_ASPECT in src/books/figure-sizes.ts.
 */

export function Transactions({ c }: { c: FigureColors }) {
  const cols = [8, 128, 248];
  const w = 104;
  return (
    <G>
      {cols.map((x, i) => (
        <G key={i}>
          <Box x={x} y={8} w={w} h={204} c={c} tone="box2" r={10} />
          <Label x={x + w / 2} y={24} lines="Transaction" c={c} size={11.5} weight="700" />
          <Box x={x + 10} y={40} w={w - 20} h={40} c={c} label={[`Owner ${i + 1}'s`, 'Public Key']} />
          <Box x={x + 10} y={100} w={w - 20} h={30} c={c} label="Hash" />
          <Box x={x + 10} y={150} w={w - 20} h={44} c={c} label={[`Owner ${i}'s`, 'Signature']} />
          <Arrow x1={x + w / 2} y1={130} x2={x + w / 2} y2={150} c={c} color={c.muted} />
          <Box x={x + 10} y={258} w={w - 20} h={40} c={c} tone="none" label={[`Owner ${i + 1}'s`, 'Private Key']} />
        </G>
      ))}
      {[0, 1].map((i) => {
        const x = cols[i];
        const nx = cols[i + 1];
        return (
          <G key={`l${i}`}>
            {/* previous transaction and next owner's public key are hashed */}
            <PathArrow pts={[[x + w, 115], [nx + 10, 115]]} c={c} color={c.muted} />
            <PathArrow pts={[[nx + w / 2, 80], [nx + w / 2, 100]]} c={c} color={c.muted} />
            {/* Verify: previous owner's public key checks the signature */}
            <PathArrow pts={[[x + w - 10, 52], [x + w + 8, 52], [x + w + 8, 164], [nx + 10, 164]]} c={c} dashed />
            <Rect x={x + w - 8} y={135} width={32} height={14} rx={3} fill={c.page} />
            <Label x={x + w + 8} y={142} lines="Verify" c={c} size={9.5} italic color={c.accent} />
            {/* Sign: previous owner's private key signs */}
            <PathArrow pts={[[x + w - 10, 278], [x + w + 8, 278], [x + w + 8, 186], [nx + 10, 186]]} c={c} />
            <Rect x={x + w - 4} y={229} width={24} height={14} rx={3} fill={c.page} />
            <Label x={x + w + 8} y={236} lines="Sign" c={c} size={9.5} italic color={c.accent} />
          </G>
        );
      })}
    </G>
  );
}

export function Timestamp({ c }: { c: FigureColors }) {
  const blocks = [16, 196];
  return (
    <G>
      {blocks.map((x, i) => (
        <G key={i}>
          <Box x={x} y={74} w={148} h={84} c={c} tone="box2" r={10} />
          <Label x={x + 74} y={92} lines="Block" c={c} size={11.5} weight="700" />
          <Box x={x + 10} y={108} w={40} h={36} c={c} label="Item" size={10} />
          <Box x={x + 56} y={108} w={40} h={36} c={c} label="Item" size={10} />
          <Label x={x + 120} y={126} lines="..." c={c} size={13} />
          <Box x={x + 34} y={8} w={80} h={30} c={c} label="Hash" />
          <Arrow x1={x + 74} y1={74} x2={x + 74} y2={38} c={c} />
        </G>
      ))}
      <PathArrow pts={[[130, 23], [230, 23]]} c={c} />
      <PathArrow pts={[[310, 23], [348, 23], [348, 60]]} c={c} />
    </G>
  );
}

export function ProofOfWork({ c }: { c: FigureColors }) {
  const blocks = [12, 194];
  return (
    <G>
      {blocks.map((x, i) => (
        <G key={i}>
          <Box x={x} y={10} w={154} h={128} c={c} tone="box2" r={10} />
          <Label x={x + 77} y={28} lines="Block" c={c} size={11.5} weight="700" />
          <Box x={x + 10} y={44} w={80} h={34} c={c} label="Prev Hash" size={10.5} />
          <Box x={x + 96} y={44} w={48} h={34} c={c} label="Nonce" size={10.5} />
          <Box x={x + 10} y={90} w={40} h={34} c={c} label="Tx" />
          <Box x={x + 56} y={90} w={40} h={34} c={c} label="Tx" />
          <Label x={x + 120} y={107} lines="..." c={c} size={13} />
        </G>
      ))}
      <PathArrow pts={[[166, 61], [204, 61]]} c={c} />
      <PathArrow pts={[[348, 74], [356, 74], [356, 146], [6, 146], [6, 61], [22, 61]]} c={c} dashed color={c.muted} />
    </G>
  );
}

function MerkleTree({ c, y, pruned }: { c: FigureColors; y: number; pruned: boolean }) {
  const leafX = [20, 104, 188, 272];
  const show = (i: number) => !pruned || i === 3;
  return (
    <G>
      <Box x={8} y={y} w={344} h={250} c={c} tone="box2" r={10} />
      <Label x={20} y={y + 16} lines="Block" c={c} size={11.5} weight="700" anchor="start" />
      <Box x={60} y={y + 30} w={240} h={78} c={c} r={8} />
      <Label x={180} y={y + 42} lines="Block Header (Block Hash)" c={c} size={10.5} weight="600" />
      <Box x={76} y={y + 54} w={100} h={22} c={c} label="Prev Hash" size={10} />
      <Box x={184} y={y + 54} w={100} h={22} c={c} label="Nonce" size={10} />
      <Box x={130} y={y + 82} w={100} h={20} c={c} label="Root Hash" size={10} />
      <Box x={62} y={y + 128} w={76} h={26} c={c} label="Hash01" size={10} />
      <Box x={222} y={y + 128} w={76} h={26} c={c} label="Hash23" size={10} />
      <Arrow x1={100} y1={y + 128} x2={160} y2={y + 102} c={c} />
      <Arrow x1={260} y1={y + 128} x2={200} y2={y + 102} c={c} />
      {leafX.map((x, i) => (
        <G key={i}>
          {!pruned || i >= 2 ? (
            <G>
              <Box x={x} y={y + 172} w={68} h={24} c={c} label={`Hash${i}`} size={10} />
              <Arrow x1={x + 34} y1={y + 172} x2={i < 2 ? 100 : 260} y2={y + 154} c={c} />
            </G>
          ) : null}
          {show(i) ? (
            <G>
              <Box x={x + 10} y={y + 214} w={48} h={24} c={c} label={`Tx${i}`} size={10} />
              <Arrow x1={x + 34} y1={y + 214} x2={x + 34} y2={y + 196} c={c} />
            </G>
          ) : null}
        </G>
      ))}
    </G>
  );
}

export function Merkle({ c }: { c: FigureColors }) {
  return (
    <G>
      <MerkleTree c={c} y={4} pruned={false} />
      <Label x={180} y={268} lines="Transactions Hashed in a Merkle Tree" c={c} size={11} italic />
      <MerkleTree c={c} y={288} pruned />
      <Label x={180} y={552} lines="After Pruning Tx0-2 from the Block" c={c} size={11} italic />
    </G>
  );
}

export function SimplifiedPaymentVerification({ c }: { c: FigureColors }) {
  const xs = [6, 124, 242];
  return (
    <G>
      <Label x={6} y={12} lines="Longest Proof-of-Work Chain" c={c} size={11.5} weight="700" anchor="start" />
      {xs.map((x, i) => (
        <G key={i}>
          <Box x={x} y={26} w={112} h={92} c={c} tone="box2" r={9} />
          <Label x={x + 56} y={40} lines="Block Header" c={c} size={10.5} weight="600" />
          <Box x={x + 6} y={52} w={56} h={26} c={c} label="Prev Hash" size={9} />
          <Box x={x + 66} y={52} w={40} h={26} c={c} label="Nonce" size={9} />
          <Box x={x + 14} y={86} w={84} h={24} c={c} label="Merkle Root" size={9.5} />
          {i < 2 ? <Arrow x1={x + 112} y1={65} x2={xs[i + 1] + 6} y2={65} c={c} /> : null}
        </G>
      ))}
      <Label x={360} y={22} lines="..." c={c} size={13} anchor="end" />
      <Box x={130} y={140} w={226} h={186} c={c} tone="none" dashed r={10} />
      <Label x={346} y={156} lines={['Merkle Branch', 'for Tx3']} c={c} size={10} italic anchor="end" color={c.accent} />
      <Box x={146} y={162} w={70} h={26} c={c} label="Hash01" size={10} />
      <Box x={226} y={162} w={70} h={26} c={c} label="Hash23" size={10} />
      <Arrow x1={181} y1={162} x2={170} y2={110} c={c} />
      <Arrow x1={261} y1={162} x2={196} y2={110} c={c} />
      <Box x={196} y={222} w={60} h={26} c={c} label="Hash2" size={10} />
      <Box x={270} y={222} w={60} h={26} c={c} label="Hash3" size={10} />
      <Arrow x1={226} y1={222} x2={255} y2={188} c={c} />
      <Arrow x1={300} y1={222} x2={267} y2={188} c={c} />
      <Box x={276} y={284} w={48} h={26} c={c} label="Tx3" size={10} />
      <Arrow x1={300} y1={284} x2={300} y2={248} c={c} />
    </G>
  );
}

export function CombiningValue({ c }: { c: FigureColors }) {
  return (
    <G>
      <Box x={110} y={8} w={140} h={184} c={c} tone="box2" r={10} />
      <Label x={180} y={26} lines="Transaction" c={c} size={11.5} weight="700" />
      <Box x={122} y={46} w={52} h={30} c={c} label="In" />
      <Box x={122} y={92} w={52} h={30} c={c} label="In" />
      <Label x={148} y={146} lines="..." c={c} size={13} />
      <Box x={186} y={46} w={52} h={30} c={c} label="Out" />
      <Label x={212} y={106} lines="..." c={c} size={13} />
      <Arrow x1={30} y1={61} x2={122} y2={61} c={c} />
      <Arrow x1={30} y1={107} x2={122} y2={107} c={c} />
      <Arrow x1={30} y1={146} x2={122} y2={146} c={c} dashed color={c.muted} />
      <Arrow x1={238} y1={61} x2={330} y2={61} c={c} />
      <Arrow x1={238} y1={106} x2={330} y2={106} c={c} dashed color={c.muted} />
    </G>
  );
}

export function Privacy({ c }: { c: FigureColors }) {
  const row = (y: number, title: string, items: { x: number; w: number; label: string | string[] }[], walls: number[], arrows: [number, number][]) => (
    <G>
      <Label x={6} y={y} lines={title} c={c} size={11.5} weight="700" anchor="start" />
      {items.map((it, i) => <Box key={i} x={it.x} y={y + 20} w={it.w} h={58} c={c} label={it.label} size={10} />)}
      {walls.map((x, i) => <Wall key={i} x={x} y={y + 12} h={74} c={c} />)}
      {arrows.map(([a, b], i) => <Arrow key={`a${i}`} x1={a} y1={y + 49} x2={b} y2={y + 49} c={c} />)}
    </G>
  );
  return (
    <G>
      {row(14, 'Traditional Privacy Model',
        [
          { x: 4, w: 62, label: 'Identities' },
          { x: 76, w: 70, label: 'Transactions' },
          { x: 156, w: 60, label: ['Trusted', 'Third', 'Party'] },
          { x: 226, w: 68, label: ['Counter-', 'party'] },
          { x: 308, w: 48, label: 'Public' },
        ],
        [298],
        [[66, 76], [146, 156], [216, 226]],
      )}
      <Line x1={6} y1={128} x2={354} y2={128} stroke={c.muted} strokeOpacity={0.4} strokeWidth={1} />
      {row(150, 'New Privacy Model',
        [
          { x: 4, w: 62, label: 'Identities' },
          { x: 92, w: 80, label: 'Transactions' },
          { x: 196, w: 60, label: 'Public' },
        ],
        [74],
        [[172, 196]],
      )}
    </G>
  );
}
