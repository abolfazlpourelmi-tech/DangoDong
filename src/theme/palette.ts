export const light = {
  canvas: '#F8F7FC',
  paper: '#FFFFFF',
  ink: '#211D39',
  solid: '#211D39',
  dangerAction: '#AA2345',
  muted: '#5D586F',
  faint: '#69637B',
  line: '#E5E2F0',
  purple: '#5940CF',
  purpleDark: '#4936B6',
  purplePale: '#EEEAFE',
  coral: '#FF7A6B',
  coralAction: '#B63D36',
  coralInk: '#993A33',   // the coral hue, dark enough to read as text
  coralPale: '#FFE9E5',
  mint: '#4FC7A4',
  mintDark: '#00674E',
  mintPale: '#E4F7F0',
  yellow: '#FFC857',
  yellowPale: '#FFF2CE',
  debt: '#AA2345',
  debtInk: '#9F2641',    // dark enough to read on debtPale
  debtPale: '#FFE8EC',
};

export const dark: typeof light = {
  ...light, solid: '#433865', canvas:'#141220', paper:'#232035', ink:'#F7F5FF', muted:'#D1CCE2', faint:'#B9B3CF', line:'#47415E',
  purple:'#7052DB', purpleDark:'#D5CBFF', purplePale:'#372E60', mintPale:'#153D39', mintDark:'#8CEAD3',
  debtPale:'#4E2436', debt:'#FF9FB5', debtInk:'#FFB1BE', yellowPale:'#43331C', coralPale:'#492837', coralInk:'#FFB4A7'
};
