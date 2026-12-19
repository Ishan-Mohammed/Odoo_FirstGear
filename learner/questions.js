/* Practice question bank: Indian road signs and common rules. 28 questions, 20 picked at random each time. */
const red = '#d7263d', blue = '#1b64c4';
const tri = (inner) => `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 6L75 70H5z" fill="#fff" stroke="${red}" stroke-width="7" stroke-linejoin="round"/>${inner}</svg>`;
const ring = (inner, bg = '#fff') => `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33" fill="${bg}" stroke="${red}" stroke-width="7"/>${inner}</svg>`;
const sq = (inner) => `<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="6" y="6" width="68" height="68" rx="8" fill="${blue}"/>${inner}</svg>`;
const em = (c, y = 58, s = 30) => `<text x="40" y="${y}" font-size="${s}" text-anchor="middle">${c}</text>`;
const slash = `<path d="M18 62L62 18" stroke="${red}" stroke-width="6"/>`;
export const SIGNS = {
  stop: `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M26 4h28l22 22v28L54 76H26L4 54V26z" fill="${red}" stroke="#fff" stroke-width="3"/><text x="40" y="47" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" font-family="Arial">STOP</text></svg>`,
  noentry: `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="35" fill="${red}"/><rect x="14" y="33" width="52" height="14" rx="2" fill="#fff"/></svg>`,
  noparking: `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33" fill="${blue}" stroke="${red}" stroke-width="7"/><text x="40" y="54" font-size="38" font-weight="800" fill="#fff" text-anchor="middle" font-family="Arial">P</text>${slash}</svg>`,
  speed40: ring(`<text x="40" y="52" font-size="30" font-weight="800" fill="#111" text-anchor="middle" font-family="Arial">40</text>`),
  oneway: sq(`<path d="M16 40h42M44 26l16 14-16 14" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`),
  school: tri(`<circle cx="31" cy="38" r="5" fill="#111"/><circle cx="49" cy="42" r="4" fill="#111"/><path d="M31 44v12M49 46v10M26 50h10M44 51h10" stroke="#111" stroke-width="4" stroke-linecap="round"/>`),
  uturn: ring(`<path d="M30 56V34a10 10 0 0120 0v10" fill="none" stroke="#111" stroke-width="6"/><path d="M42 40l8 10 8-10z" fill="#111"/>${slash}`),
  horn: ring(`${em('📯', 54, 28)}${slash}`),
  zebra: sq(`<path d="M12 62h56M14 54h52" stroke="#fff" stroke-width="3" stroke-dasharray="6 4"/><circle cx="40" cy="22" r="6" fill="#fff"/><path d="M40 30v14M40 34l-9 8M40 34l9 8M40 44l-7 11M40 44l7 11" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`),
  giveway: `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 74L5 10h70z" fill="#fff" stroke="${red}" stroke-width="7" stroke-linejoin="round"/></svg>`,
  hospital: sq(`<rect x="32" y="16" width="16" height="48" rx="2" fill="#fff"/><rect x="16" y="32" width="48" height="16" rx="2" fill="#fff"/>`),
  petrol: sq(em('⛽', 56, 38)),
  work: tri(em('🚧', 58, 28)),
  leftcurve: tri(`<path d="M52 62V46C52 36 40 36 34 30" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round"/><path d="M28 36l8-10 4 12z" fill="#111"/>`),
};
const S = (sign, q, ok, bad) => ({ sign, q, options: [ok, ...bad], answer: 0 });
const T = (q, ok, bad) => ({ sign: null, q, options: [ok, ...bad], answer: 0 });
const BANK = [
  S('stop', 'What does this sign tell you to do?', 'Come to a complete stop', ['Slow down only', 'Give way to buses', 'Stop only if traffic is coming']),
  S('noentry', 'What does this sign mean?', 'No entry for vehicles', ['One way road', 'No parking', 'Road closed for repairs']),
  S('noparking', 'What does this sign mean?', 'Parking is prohibited', ['Parking for two-wheelers only', 'Paid parking ahead', 'Petrol pump ahead']),
  S('speed40', 'What does this sign mean?', 'Maximum speed limit 40', ['Minimum speed 40', 'Road number 40', 'Speed breaker in 40 metres']),
  S('oneway', 'What does this sign mean?', 'One way road', ['No entry', 'Turn right only', 'Dead end ahead']),
  S('school', 'What does this sign warn you about?', 'A school is ahead', ['A playground for adults', 'A zebra crossing only', 'A hospital zone']),
  S('uturn', 'What does this sign mean?', 'U-turn is prohibited', ['U-turn only', 'Roundabout ahead', 'Turn left only']),
  S('horn', 'What does this sign mean?', 'Do not use the horn', ['Use the horn here', 'Music shop ahead', 'Noisy road']),
  S('zebra', 'What does this sign mean?', 'Pedestrian crossing ahead', ['Footpath ends', 'Cycle track', 'Railway crossing']),
  S('giveway', 'What does this inverted triangle sign mean?', 'Give way to other traffic', ['Stop completely', 'Danger ahead', 'Speed breaker ahead']),
  S('hospital', 'What does this sign show?', 'A hospital is nearby', ['A first aid shop only', 'A police station', 'A blood bank only']),
  S('petrol', 'What does this sign show?', 'Petrol pump ahead', ['Fuel is not allowed', 'Gas leak area', 'Service station for cars only']),
  S('work', 'What does this sign warn you about?', 'Men at work on the road', ['A new road is open', 'A police checkpoint', 'A parking area']),
  S('leftcurve', 'What does this sign warn you about?', 'A sharp curve to the left', ['A left turn is not allowed', 'A one way to the left', 'A hairpin to the right']),
  T('The traffic light is red. What should you do?', 'Stop behind the stop line', ['Slow down and cross', 'Honk and go', 'Stop on the zebra crossing']),
  T('Before turning, what must you do?', 'Give the correct signal in good time', ['Speed up', 'Switch on the hazard lights', 'Honk three times']),
  T('Who must wear a seat belt in a car?', 'Front seat occupants must wear it, and it is safest for everyone', ['Only the driver at night', 'Only on highways', 'Nobody inside the city']),
  T('Is it safe to use a mobile phone while driving?', 'No, it is unsafe and can be fined', ['Yes, on short calls', 'Yes, on a quiet road', 'Yes, if you hold it low']),
  T('Which side should you normally overtake on?', 'The right side', ['The left side', 'Either side, whichever is free', 'On the footpath']),
  T('An ambulance with a siren comes up behind you. What do you do?', 'Move aside safely and let it pass', ['Speed up to stay ahead', 'Block it to stay in lane', 'Stop in the middle of the road']),
  T('At a zebra crossing a pedestrian is waiting. What do you do?', 'Slow down and give way', ['Honk so they hurry', 'Drive around them', 'Speed up to pass first']),
  T('Is drinking and driving allowed?', 'Never. It is illegal and dangerous', ['Yes, one drink is fine', 'Yes, at night only', 'Yes, on a quiet road']),
  T('Which documents should you carry while driving?', 'Licence, registration, insurance and pollution certificate', ['Only a library card', 'Only the car key', 'Only a bank passbook']),
  T('Who must wear a helmet on a scooter?', 'The rider, and the pillion rider too', ['Nobody in the city', 'Only on highways', 'Only the pillion']),
  T('You feel sleepy while driving. What is the best thing to do?', 'Stop in a safe place and rest', ['Turn the music up', 'Open the window and keep going', 'Drive faster to finish sooner']),
  T('What is a safe following distance in traffic?', 'Enough gap to stop safely, more in rain', ['As close as possible', 'Bumper to bumper', 'One metre at any speed']),
  T('What does a yellow (amber) light mean?', 'Get ready to stop if it is safe to do so', ['Speed up to cross', 'Go, it is the same as green', 'Reverse']),
  T('When should you use the horn?', 'Only when it is needed to warn others', ['Whenever the road is crowded', 'To hurry the vehicle ahead', 'At every junction']),
];
export function makeQuestions(n = 20) {
  const pool = BANK.map((b) => ({ ...b }));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n).map((b, i) => {
    const order = b.options.map((t, k) => ({ t, ok: k === 0 })).sort(() => Math.random() - 0.5);
    return { id: i + 1, svg: b.sign ? SIGNS[b.sign] : '', q: b.q, options: order.map((o) => o.t), answer: order.findIndex((o) => o.ok) };
  });
}
