import { MOCKS } from './mocks.jsx';
import { focusStyle } from './frame.js';

export const isPhone = (item) => (item.image ? !!item.phone : !!MOCKS[item.mock]?.phone);

// One project screen: the real screenshot when there is one, otherwise the
// concept design. Sizes itself from --w (the width it is shown at).
export default function Screen({ item }) {
  if (item.image) return <img src={item.image} alt={item.title} draggable="false" loading="lazy" style={focusStyle(item.focus)} />;
  const Comp = MOCKS[item.mock]?.Comp;
  return Comp ? <Comp /> : null;
}
