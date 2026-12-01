// Brand text and contact details.
// Fabrics and Atelier looks are managed in the admin panel (/admin) — not here.
// starterFabrics / starterLooks are only used once, to fill an empty database on first run.

module.exports = {
  brand: 'Loamire',
  tagline: 'Artfully dyed. Made to create.',
  currency: 'GH₵',

  contact: {
    phone: '059 579 0327',
    whatsapp: '233595790327',      // phone in international format, no + or spaces
    email: 'loreenakosuamireku@gmail.com',
    hours: 'Weekdays, 9:00am – 5:00pm',  // appointment hours
    instagram: 'its_roeeen',       // TODO: confirm the Instagram handle
    tiktok: 'Loresa',              // TODO: confirm the TikTok handle
    location: 'Accra & Kumasi, Ghana',
    delivery: 'Delivery to other regions available',
  },

  interests: [
    'Fabric order (Textiles)',
    'Custom colour fabric',
    'Custom piece (Atelier)',
    'Made-to-measure (Atelier)',
    'Ready-to-wear waitlist',
    'Wholesale / boutique',
    'Something else',
  ],

  textiles: {
    name: 'Loamire Textiles',
    headline: 'Natural beauty. Timeless textures.',
    intro:
      'Hand-dyed fabrics, made using carefully sourced materials and thoughtful dyeing techniques to bring you colours that are unique, organic and full of character.',
    features: [
      { title: 'Hand dyed', text: 'Each piece is uniquely hand-dyed with care.' },
      { title: 'Quality fabrics', text: 'We use premium fabrics for the best results.' },
      { title: 'Premium textiles', text: 'Textiles that inspire creativity and elegance.' },
      { title: 'Made with care', text: 'Thoughtfully crafted for you.' },
    ],
    perfectFor: ['Fashion designers', 'Boutique owners', 'DIY creatives', 'Home & lifestyle projects'],
    quote: 'Colour in its most natural form.',
    footerLine: 'One fabric. Endless possibilities.',
  },

  // "Choose your own colour" designer on the Textiles page
  customColour: {
    defaults: ['#1f9e98', '#d9a92a', '#5b3a29'],
    palette: [
      { name: 'Midnight Black', hex: '#1c1c1e' },
      { name: 'Stonewash Indigo', hex: '#2f3d55' },
      { name: 'Sky Blue', hex: '#7fa7d1' },
      { name: 'Turquoise', hex: '#1f9e98' },
      { name: 'Emerald', hex: '#0f6b5a' },
      { name: 'Olive', hex: '#4b5232' },
      { name: 'Mustard', hex: '#d9a92a' },
      { name: 'Sunflower', hex: '#f2c230' },
      { name: 'Terracotta', hex: '#c27a4e' },
      { name: 'Rust', hex: '#b5562c' },
      { name: 'Cocoa', hex: '#5b3a29' },
      { name: 'Wine', hex: '#5b1820' },
      { name: 'Fuchsia', hex: '#e0476a' },
      { name: 'Blush', hex: '#f2c4cf' },
      { name: 'Lavender', hex: '#9b8ac4' },
      { name: 'Silver Grey', hex: '#c9ccd2' },
    ],
    techniques: [
      { name: 'Tie-dye', text: 'Crumpled and bound for organic bursts of colour.' },
      { name: 'Batik (wax-resist)', text: 'Hand-drawn wax shapes, strokes and splashes.' },
      { name: 'Streak / ombré', text: 'Long, flowing streaks that melt into each other.' },
      { name: 'Speckled', text: 'Scattered dots and splashes over a dyed base.' },
      { name: 'Help me choose', text: "Not sure? We'll suggest a style for your colours." },
    ],
  },

  atelier: {
    name: 'Loamire Atelier',
    tagline: 'Elegance, cut differently.',
    intro:
      'From your first sketch to the final fitting, Loamire Atelier creates garments shaped to you — in our signature hand-dyed fabrics, a classic fabric of your choice, or one you bring to us.',

    // "Sewn in any fabric" section on the Atelier page
    anyFabric: {
      eyebrow: 'Your fabric, our craft',
      heading: 'Any fabric, beautifully made.',
      intro:
        'Loamire is more than hand-dyed textiles. Our atelier sews with every kind of fabric — so whatever you choose, it is cut, fitted and finished with the same care.',
      options: [
        { title: 'Our hand-dyed fabrics', text: 'Choose one of our signature colourways, or design a colour that is entirely yours.', link: '/textiles', linkText: 'See our fabrics' },
        { title: 'Classic fabrics', text: 'Prefer something simple? Pick from our everyday plain and printed fabrics, and we will sew it for you.', link: '/atelier/request', linkText: 'Start your piece' },
        { title: 'Undyed, natural fabric', text: 'Love a clean, natural look? We sew with undyed fabric too, just as it is.', link: '/atelier/request', linkText: 'Start your piece' },
        { title: 'Bring your own fabric', text: 'Already have a fabric you love? Bring it to us and we will turn it into a piece made just for you.', link: '/atelier/request?fabric=own', linkText: 'Book a sewing appointment' },
      ],
    },
    services: [
      { key: 'Custom', title: 'Custom', text: 'A one-of-one piece designed with you, from fabric choice to final silhouette.', comingSoon: false },
      { key: 'Made-to-measure', title: 'Made-to-measure', text: 'Our designs, cut and tailored to your exact measurements for a perfect fit.', comingSoon: false },
      { key: 'Ready-to-wear', title: 'Ready-to-wear', text: 'A collection of Loamire pieces, ready to take home.', comingSoon: true },
    ],
    // Options for the "Start your piece" form (/atelier/request)
    request: {
      occasions: ['Wedding / engagement', 'Birthday', 'Graduation', 'Party / event', 'Church / naming ceremony', 'Work', 'Everyday wear', 'Other'],
      garments: ['Maxi dress', 'Midi / mini dress', 'Gown', 'Two-piece / co-ord set', 'Jumpsuit', 'Skirt', 'Top / corset', 'Trousers', 'Jacket / shirt', 'Kaftan / boubou', "Men's wear", 'Other'],
      budgets: ['GH₵ 300 – 500', 'GH₵ 500 – 1,000', 'GH₵ 1,000 – 2,000', 'GH₵ 2,000 and above', 'Not sure yet'],
      priceNote: 'Prices start from GH₵ 300, depending on the style and fabric.',
      measurements: [
        { key: 'bust', label: 'Bust' },
        { key: 'waist', label: 'Waist' },
        { key: 'hips', label: 'Hips' },
        { key: 'shoulder', label: 'Shoulder width' },
        { key: 'length', label: 'Desired length' },
        { key: 'height', label: 'Height' },
      ],
      maxPhotos: 4,
    },
    process: [
      { title: 'Consultation', text: 'Tell us about the occasion, your style and your ideas.' },
      { title: 'Choose your fabric', text: 'Hand-dyed, classic, undyed — or bring your own.' },
      { title: 'Measure & fit', text: 'We take your measurements and refine the fit with you.' },
      { title: 'Your piece', text: 'Finished by hand, ready for its moment.' },
    ],
  },

  starterFabrics: [
    { name: 'Stonewash Indigo', description: 'Deep blue washed through with soft, cloudy light.', price: '', colors: ['#2f3d55', '#6d7f99', '#c9cfd8'] },
    { name: 'Cocoa Bark', description: 'Warm browns layered like tree bark after rain.', price: '', colors: ['#5b3a29', '#a0714f', '#e2c9ad'] },
    { name: 'Olive Fern', description: 'Earthy greens with botanical, leaf-printed texture.', price: '', colors: ['#4b5232', '#8a8f5c', '#d6d2a8'] },
    { name: 'Wildflower Bloom', description: 'Rust and blush tones scattered with floral marks.', price: '', colors: ['#7a2e2a', '#c98a5a', '#ead7c0'] },
    { name: 'Earth Clay', description: 'Sun-baked terracotta fading to sand.', price: '', colors: ['#8a4b2f', '#c27a4e', '#efd9c2'] },
  ],

  starterLooks: [
    { title: 'Sunset Draped Gown', category: 'Custom', description: 'Off-shoulder draped gown in hand-dyed rust and wine.', colors: ['#5b1820', '#b5562c', '#e3a66b'] },
    { title: 'Olive Fern Wrap Dress', category: 'Made-to-measure', description: 'Fluid wrap silhouette cut to your measurements.', colors: ['#4b5232', '#8a8f5c', '#d6d2a8'] },
    { title: 'Indigo Two-Piece', category: 'Made-to-measure', description: 'Tailored top and wide-leg trouser in Stonewash Indigo.', colors: ['#2f3d55', '#6d7f99', '#c9cfd8'] },
  ],
};
