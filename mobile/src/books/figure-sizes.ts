/** Height / width of each redrawn figure's viewBox. Shared by the paginator and the SVGs. */
export const FIGURE_ASPECT: Record<string, number> = {
  'bitcoin-transactions': 330 / 360,
  'bitcoin-timestamp': 170 / 360,
  'bitcoin-pow': 150 / 360,
  'bitcoin-merkle': 560 / 360,
  'bitcoin-spv': 330 / 360,
  'bitcoin-combining': 200 / 360,
  'bitcoin-privacy': 270 / 360,
  'eth-utxo-transition': 434 / 360,
  'eth-blocks': 392 / 360,
  'eth-spv': 252 / 360,
  'eth-ether-transition': 722 / 360,
  'eth-apply-block': 214 / 360,
  'eth-inflation': 214 / 360,
};
