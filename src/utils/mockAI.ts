// Mock AI Service for Mindoney
// Simulates a "Poetic Soul" analyzing user behavior

export interface AIReport {
  title: string;
  content: string;
  quote: string;
}

const TEMPLATES = [
  {
    content: "这 {days} 天，{money} 元，不再是冰冷的数字。它们是你 {mindCount} 次路过诱惑时，咽下口水后转身离开的背影；是你与欲望对抗的回响。你拥有的不再是一台冷冰冰的商品，而是一段被你亲手雕刻的时光。",
    quote: "—— 每一笔克制，都是为了在更高处相见。"
  },
  {
    content: "星光不问赶路人。当你在深夜记下那一笔笔“忍耐”时，你其实正在为此刻的获得铸造灵魂。{totalPrice} 元的重量很轻，但你付出的心力很重。请好好珍惜它，因为它含有你灵魂的碎片。",
    quote: "—— 所有的获得，都是意志的显现。"
  },
  {
    content: "恭喜。不仅仅是因为你买到了它，更是因为你战胜了名为“即时满足”的怪兽。在这段旅程中，你 {mindCount} 次选择了延迟满足，这比商品本身更珍贵。",
    quote: "—— 真正的富有，是对欲望的掌控。"
  },
  {
    content: "这一刻像一颗星在夜里亮起。你把 {days} 天的克制与专注，压进 {totalPrice} 元的重量里。它很轻，却有回响。你不是购买，你是在把自己雕刻成想要的样子。",
    quote: "—— 星辰不语，但记得你的努力。"
  }
];

export const generateDreamReport = async (
  dreamTitle: string,
  totalPrice: number,
  daysUsed: number,
  mindCount: number
): Promise<AIReport> => {
  
  // Simulate AI thinking delay
  await new Promise(resolve => setTimeout(resolve, 1500));

  const template = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];

  // Simple string replacement
  let text = template.content
    .replace('{money}', totalPrice.toString())
    .replace('{totalPrice}', totalPrice.toString())
    .replace('{days}', daysUsed.toString())
    .replace('{mindCount}', mindCount.toString());

  return {
    title: `致拥有 ${dreamTitle} 的你`,
    content: text,
    quote: template.quote
  };
};
