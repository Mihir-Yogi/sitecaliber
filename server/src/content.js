// Hero copy served by the API, so it can be changed without rebuilding the client.
export const content = {
  brand: 'SITECALIBER',
  nav: ['Work', 'Services', 'Process', 'Stack', 'Studio'],
  headline: { muted: 'Your business,', strong: 'connected to', accent: 'technology.' },
  subline: 'Websites and tools that bring you more customers.',
  cta: "Let's connect",
  // Shown when "Let's connect" is pressed. Leave a value empty to hide that option.
  // Numbers with country code, e.g. '+91 98765 43210'.
  contact: {
    whatsapp: '+91 73832 96446',
    phone: '+91 73832 96446',
    email: 'work.mihiryogi@gmail.com',
    message: "Hi, I'd like to talk about a website for my business.",
  },

  // Heading above the project wall: a short tagline, a headline with one
  // serif-italic accent word, and a single subtitle.
  work: {
    tagline: 'Selected work',
    headline: { before: 'Websites built to', accent: 'win', after: 'customers.' },
    subline: 'Premium, fast and made to turn visitors into clients.',
  },

  // Projects on the curved wall. Concept entries are fictional sample designs
  // and stay labelled "Concept". For real work use:
  //   { title, category, image: '/work/name.jpg', phone: true|false, url }
  // (screenshots go in client/public/work; with a `url`, clicking the screen opens the live site).
  showcase: [
    { title: 'Ember & Oak', category: 'Restaurant', mock: 'ember', concept: true },
    { title: 'Northside Clinic', category: 'Healthcare', mock: 'clinic', concept: true },
    { title: 'Loom & Thread', category: 'Online store', mock: 'loom', concept: true },
    { title: 'Keystone Homes', category: 'Real estate', mock: 'keystone', concept: true },
    { title: 'Aria Mehta', category: 'Coaching', mock: 'aria', concept: true },
    { title: 'Ledgerly', category: 'Dashboard', mock: 'ledgerly', concept: true },
    { title: 'Pulse Studio', category: 'Fitness', mock: 'pulse', concept: true },
    { title: 'Morning Ritual', category: 'Café', mock: 'ritual', concept: true },
    { title: 'Glow Salon', category: 'Salon', mock: 'glow', concept: true },
    { title: 'Fieldwork', category: 'Architecture', mock: 'fieldwork', concept: true },
  ],
};
