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
    // Town shown in the footer; it matches the Google Business Profile.
    location: 'Mehsana, Gujarat',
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
  // Services: three plans and optional add-ons. Visitors pick a plan, tick
  // add-ons and send the package on WhatsApp. Prices are in rupees.
  founder: {
    tagline: 'Who you work with',
    headline: { before: "Hi, I'm", accent: 'Mihir.' },
    text: [
      'I started SITECALIBER to give growing businesses websites that bring in customers, and that they truly own.',
      "From our first chat to handover, I'm your point of contact. You always know who is building your website, and who to call when you need something.",
    ],
    name: 'Mihir Yogi',
    role: 'Founder, SITECALIBER',
    chip: 'Founder',
    photo: '/founder.webp',
    photoFallback: '/founder.jpg',
    cta: 'Say hello on WhatsApp',
    message: "Hi Mihir, I'd like to talk about a website for my business.",
  },
  process: {
    tagline: 'How it works',
    headline: { before: 'From first chat to', accent: 'your', after: 'website.' },
    subline: 'Six clear steps, done together. You always know what happens next, and why.',
    steps: [
      {
        title: "Let's talk",
        text: 'We book a one-on-one meeting. The date is fixed; the time is whatever suits you.',
        you: 'Tell us about your business and your idea',
        we: 'Listen, and note down what you need',
        details: ['A one-on-one meeting, just you and us', 'A fixed date, at a time that suits you', 'Your goals, customers and ideas written down'],
      },
      {
        title: 'Understand everything',
        key: 'Most important step',
        text: 'Before any work starts, we explain the whole project: what we will build, why, and what you are paying for.',
        you: 'Ask anything, as many times as you like',
        we: 'Explain every page, feature and cost in plain words',
        details: ['What your website will have, page by page', 'Why each part is there and what it does for your business', 'A clear price breakdown, so you know what you are paying for', 'The timeline, from start to handover'],
      },
      {
        title: 'You approve',
        text: 'Work starts only after everything is clear and you say yes.',
        you: 'Approve the plan',
        we: 'Fix the scope and the delivery date',
        details: ['Everything agreed is written down', 'A fixed delivery date', 'No work starts until you are happy with the plan'],
      },
      {
        title: 'We build',
        text: 'We make your website in the time we promised.',
        you: 'Send your photos and business details',
        we: 'Design and build everything agreed',
        details: ['A design that matches your brand', 'Works on mobile, tablet and desktop', 'Delivered in the agreed time'],
      },
      {
        title: 'We check',
        text: 'Before handover we test the live website and confirm every promised service is there.',
        you: 'See your website live',
        we: 'Tick off everything against the agreed list',
        details: ['The live website tested page by page', 'Every promised feature and service ticked off', 'Anything missing is fixed before handover'],
      },
      {
        title: 'You own it',
        text: 'Your website, your accounts, your control. We hand over everything you need to run it.',
        you: 'Get full ownership and access',
        we: 'Hand over everything, with short how-to videos',
        details: ['Domain, hosting and paid services in your name', 'Admin panel (CMS) and account logins', 'Short video guides: setup, filling in your details and making changes', 'Source code files and a data backup', 'Important documents and deployment details'],
      },
    ],
    closing: { before: "Delivering a website isn't just about making it work. It's about making sure you can", accent: 'own', after: 'and manage it.' },
  },
  services: {
    tagline: 'Services',
    headline: { before: 'What will', accent: 'your', after: 'website cost?' },
    subline: 'Pick what you need and see an estimated starting price.',
    plans: [
      {
        id: 'starter',
        highlights: ['Up to 5 pages with a custom design', 'WhatsApp chat and click-to-call buttons', 'Contact form and Google Map', 'Free domain and hosting for 1 year', 'Basic SEO setup', '1 month of free support'],
        name: 'Starter',
        price: 5999,
        dot: '#22c55e',
        for: 'For shops, clinics, coaching classes and small businesses that need an online presence.',
        delivery: '5–7 days',
        groups: [
          { title: 'Website', items: ['Up to 5 pages (Home, About, Services, Gallery, Contact)', 'Custom design that matches your brand', 'Works on mobile, tablet and desktop'] },
          { title: 'Features', items: ['Contact or enquiry form', 'WhatsApp chat button and click-to-call button', 'Google Map location', 'Social media links (Instagram, Facebook, etc.)'] },
          { title: 'Setup', items: ['Free domain (.in or .com) and hosting for 1 year', 'SSL certificate, so your site is secure (https)', 'Basic SEO setup (page titles and descriptions)'] },
          { title: 'Service', items: ['2 rounds of revisions', 'Delivery in 5–7 days', '1 month of free support after launch'] },
        ],
      },
      {
        id: 'business',
        highlights: ['Up to 15 pages', 'Admin panel to edit text and photos yourself', 'Shop manager (lite): bookings, billing, stock and accounts', 'Google Business Profile and SEO for every page', 'Blog, testimonials, FAQ and gallery', '2 months of free support and training'],
        name: 'Business',
        price: 10000,
        dot: '#3b82f6',
        popular: true,
        for: 'For growing businesses that want to be found on Google and get more enquiries.',
        delivery: '10–15 days',
        includes: 'Everything in Starter, plus',
        groups: [
          { items: ['Up to 15 pages', 'Admin panel, so you can edit text and photos yourself', 'Blog section for news and updates', 'Google Business Profile setup, so you show up on Google Maps', 'SEO for every page', 'Google Analytics and Search Console setup', 'Speed optimisation', 'Testimonials, FAQ and photo gallery sections', '1 business email address', '3 rounds of revisions', 'Delivery in 10–15 days', '2 months of free support and a 30-minute training session on using the admin panel'] },
          {
            title: 'Shop manager (lite)',
            note: 'Run bookings, billing, stock, staff and accounts from the same admin panel.',
            dropdowns: [
              { title: 'Bookings', items: ['Online booking by service, staff member and time slot', 'Day calendar for each staff member', 'Walk-in queue alongside booked customers', 'Reminder to the customer on WhatsApp in one tap'] },
              { title: 'Billing', items: ['Product and service list with prices', 'Packages and memberships', 'GST and non-GST invoices', 'Download the bill as a PDF or share it on WhatsApp', 'Payment mode tracking (cash, UPI, card, credit)'] },
              { title: 'Customers', items: ['Customer history: past purchases, visits and notes', 'Membership and prepaid balance', 'Birthday list for offers'] },
              { title: 'Staff', items: ['Staff attendance', 'Commission for each staff member', 'Sales report for each staff member'] },
              { title: 'Stock', items: ['Product list with prices and stock quantity (up to 500 products)', 'Stock in and stock out entries', 'Low-stock alerts'] },
              { title: 'Accounts tracking', items: ['Daily sales register', 'Expense entries (rent, salary, electricity, etc.)', 'Customer credit (udhaar) ledger with balance due', 'Monthly profit and loss report', 'Excel export for your CA'] },
            ],
          },
        ],
      },
      {
        id: 'ecommerce',
        highlights: ['Online store with cart and checkout', 'Up to 50 products uploaded', 'UPI, card, net banking and Cash on Delivery', 'Customer login, coupons and shipping setup', 'Stock (inventory) management', '3 months of free support and training'],
        name: 'E-commerce',
        price: 20000,
        dot: '#a855f7',
        for: 'For businesses that want to sell products online.',
        delivery: '20–25 days',
        includes: 'Everything in Business, plus',
        groups: [
          { items: ['Online store with cart and checkout', 'Up to 50 products uploaded, with photos, prices and categories', 'Payment gateway: UPI, cards and net banking (through Razorpay or similar), plus Cash on Delivery', 'Order notifications by email', 'Customer login and order history', 'Discount coupon codes', 'Shipping charges setup', 'Stock (inventory) management', 'Policy pages (Privacy, Refund, Terms), which payment gateways usually require', 'Delivery in 20–25 days', '3 months of free support and a 1-hour training session on managing orders and products'] },
        ],
      },
    ],
    estimator: {
      pageCost: 300,
      maxPages: 40,
      types: [
        { id: 'business', name: 'Business website', desc: 'Show your business and get calls and enquiries', base: 5999, pages: 5, offers: ['admin', 'sections', 'blog', 'gbp', 'analytics', 'email', 'booking', 'shop', 'payments', 'lang'], plan: 'starter', bundle: { plan: 'business', pages: 15, features: ['admin', 'sections', 'blog', 'gbp', 'analytics', 'email', 'booking', 'shop'] } },
        { id: 'portfolio', name: 'Portfolio', desc: 'Show your work and get hired', base: 5999, pages: 5, offers: ['admin', 'sections', 'blog', 'gbp', 'analytics', 'email', 'booking', 'lang'], plan: 'starter', bundle: { plan: 'business', pages: 15, features: ['admin', 'sections', 'blog', 'gbp', 'analytics', 'email', 'booking', 'shop'] } },
        { id: 'store', name: 'Online store', desc: 'Sell products with a cart and online payments', base: 20000, pages: 15, offers: ['admin', 'sections', 'blog', 'gbp', 'analytics', 'email', 'booking', 'shop', 'payments', 'lang'], plan: 'ecommerce', included: ['admin', 'sections', 'blog', 'gbp', 'analytics', 'email', 'booking', 'shop', 'payments'] },
      ],
      included: ['Mobile-friendly custom design', 'Contact form', 'WhatsApp and call buttons', 'Google Map', 'Free domain and hosting for 1 year', 'SSL and basic SEO'],
      features: [
        { id: 'admin', name: 'Admin panel', note: 'Edit text and photos yourself', price: 1500 },
        { id: 'sections', name: 'Testimonials, FAQ and gallery', price: 700 },
        { id: 'blog', name: 'Blog', note: 'News and updates', price: 800 },
        { id: 'gbp', name: 'Google Business Profile', note: 'Show up on Google Maps', price: 500 },
        { id: 'analytics', name: 'Google Analytics and Search Console', price: 300 },
        { id: 'email', name: 'Business email address', price: 500 },
        { id: 'booking', name: 'Online booking', note: 'By service, staff member and time slot', price: 2000 },
        { id: 'shop', name: 'Shop manager (lite)', note: 'Billing, stock, staff and accounts', price: 3000 },
        { id: 'payments', name: 'Online payments', note: 'UPI, cards and net banking', price: 2500 },
        { id: 'lang', name: 'More than one language', price: 2000 },
      ],
      note: 'This is an estimate to help you plan, not a final quotation. We confirm the exact price after our first meeting, once we understand your project.',
    },
    addons: [
      {
        title: 'WhatsApp',
        items: [{ id: 'wa-setup', name: 'WhatsApp Business App setup', price: 999, freeWith: ['ecommerce'] }],
      },
      {
        title: 'Design & branding',
        items: [
          { id: 'logo', name: 'Logo design', price: 1999 },
          { id: 'card', name: 'Visiting card design', price: 499 },
          { id: 'social', name: 'Social media post designs', note: '10 posts', price: 1999 },
          { id: 'festival', name: 'Festival greeting posts', note: '5 posts', price: 999 },
        ],
      },
    ],
  },
  // Design gallery: filled from the desk (Work → Designs). Hidden until the first design is added.
  designs: {
    tagline: 'Design work',
    headline: { before: 'Designs that', accent: 'get noticed', after: 'online and in print.' },
    subline: 'Instagram posts, business cards, menus and posters made for local brands.',
    more: 'Show more designs',
  },
  reviews: {
    tagline: 'Reviews',
    headline: { before: 'What clients', accent: 'say', after: 'about us.' },
    subline: 'Honest words from the people we have built for.',
    empty: "No reviews yet. If we've worked together, you can be the first.",
    write: 'Write a review',
    form: {
      title: 'Share your experience',
      nameLabel: 'Your name',
      ratingLabel: 'Your rating',
      textLabel: 'Your review',
      textHint: 'What did we build, and how was working together?',
      businessLabel: 'Your business (optional)',
      submit: 'Post review',
      thanks: 'Thank you! Your review is live.',
    },
  },
  footer: {
    headline: { before: 'Have a project in', accent: 'mind?' },
    subline: "Send a message and we'll get back to you with next steps.",
    cta: 'Message on WhatsApp',
    blurb: 'Websites and tools that bring you more customers.',
    links: [
      { label: 'Work', href: '#work' },
      { label: 'About', href: '#studio' },
      { label: 'How it works', href: '#process' },
      { label: 'Pricing', href: '#services' },
      { label: 'Reviews', href: '#reviews' },
      { label: 'Start a project', href: '#start' },
    ],
  },
  inquiry: {
    tagline: 'Start a project',
    headline: { before: 'Tell us about', accent: 'your', after: 'project.' },
    subline: 'A few quick taps. We turn your answers into a clear project brief.',
    steps: [
      { id: 'type', q: 'What type of website do you need?', kind: 'one', options: ['Business website', 'Online store', 'Booking website', 'Portfolio', 'Landing page', 'Not sure yet'] },
      { id: 'business', q: 'What is your business?', kind: 'business', placeholder: 'Business name (optional)', options: ['Shop or retail', 'Salon and beauty', 'Clinic and health', 'Restaurant or café', 'Coaching and education', 'Professional services', 'Something else'] },
      { id: 'features', q: 'What features do you need?', kind: 'many', hint: 'Pick as many as you like.', options: ['Contact form', 'WhatsApp button', 'Online booking', 'Online payments', 'Product catalogue', 'Admin panel to edit content', 'Billing and stock', 'Blog', 'Photo gallery', 'Google Maps and SEO', 'More than one language'] },
      { id: 'budget', q: "What's your approximate budget?", kind: 'one', options: ['Under ₹6,000', '₹6,000 – ₹10,000', '₹10,000 – ₹20,000', '₹20,000 or more', 'Not sure yet'] },
      { id: 'launch', q: 'When do you want to launch?', kind: 'one', options: ['As soon as possible', 'Within 2 weeks', 'Within a month', 'In 1–3 months', 'Just exploring'] },
      { id: 'you', q: 'Who should we reply to?', kind: 'you', namePlaceholder: 'Your name', notePlaceholder: 'Anything else we should know? (optional)' },
    ],
    brief: { title: 'Your project brief', note: 'Check it over, then send it in one tap.' },
  },
};
