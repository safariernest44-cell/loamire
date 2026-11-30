// Gives any colour code (e.g. #169ced) a plain-English name (e.g. "Azure Blue").
// Used by the website (customer sees the name while choosing) and by the server/admin.
(function (root) {
  const NAMES = [
    ['Black', '#000000'], ['Charcoal', '#36363a'], ['Dark Grey', '#5e5e63'], ['Grey', '#8c8c90'],
    ['Silver Grey', '#c9ccd2'], ['Light Grey', '#e2e2e2'], ['White', '#ffffff'], ['Ivory', '#fffbea'],
    ['Cream', '#f3e9d2'], ['Beige', '#dcc9a8'], ['Sand', '#cdb38b'], ['Tan', '#b08b5f'],
    ['Camel', '#c19a6b'], ['Brown', '#7b4a2a'], ['Cocoa', '#5b3a29'], ['Chocolate', '#3f2417'],
    ['Maroon', '#6b1020'], ['Wine', '#5b1820'], ['Burgundy', '#80203a'], ['Crimson', '#c0182f'],
    ['Red', '#e02424'], ['Coral', '#f2735f'], ['Salmon', '#f59a85'], ['Peach', '#f7c4a3'],
    ['Orange', '#f07c1a'], ['Burnt Orange', '#c75a14'], ['Rust', '#b5562c'], ['Terracotta', '#c27a4e'],
    ['Gold', '#c9a227'], ['Mustard', '#d9a92a'], ['Sunflower Yellow', '#f2c230'], ['Yellow', '#f7e017'],
    ['Lemon', '#f6f07a'], ['Lime Green', '#9acd32'], ['Green', '#2e9e48'], ['Emerald Green', '#0f6b5a'],
    ['Forest Green', '#1f4d2b'], ['Olive', '#4b5232'], ['Sage', '#a3b18a'], ['Mint', '#a8e6cf'],
    ['Teal', '#127a7a'], ['Turquoise', '#1f9e98'], ['Aqua', '#5fd7d5'], ['Sky Blue', '#7fc4ee'],
    ['Azure Blue', '#1a9be8'], ['Cornflower Blue', '#6495ed'], ['Royal Blue', '#2a4fc9'], ['Blue', '#1f3fd6'],
    ['Navy Blue', '#1b2a52'], ['Indigo', '#2f3d55'], ['Purple', '#6f2da8'], ['Violet', '#8a4fd0'],
    ['Lavender', '#b9a6e0'], ['Lilac', '#cfa8d8'], ['Plum', '#6b2d5c'], ['Magenta', '#d1278c'],
    ['Fuchsia', '#e0476a'], ['Hot Pink', '#f25ca8'], ['Pink', '#f49ac2'], ['Blush Pink', '#f2c4cf'],
  ];

  NAMES.push(['Orange', '#ffa500'], ['Olive', '#808000'], ['Deep Purple', '#4b0082'], ['Brown', '#8b4513'], ['Khaki', '#c3b091'], ['Dark Blue', '#00008b'], ['Reddish Brown', '#a52a2a']);

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  // Convert to CIELAB, where distances match how people see colour differences
  function lab(hex) {
    const lin = rgb(hex).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    const x = (lin[0] * 0.4124 + lin[1] * 0.3576 + lin[2] * 0.1805) / 0.95047;
    const y = lin[0] * 0.2126 + lin[1] * 0.7152 + lin[2] * 0.0722;
    const z = (lin[0] * 0.0193 + lin[1] * 0.1192 + lin[2] * 0.9505) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  }
  const LABS = NAMES.map((n) => lab(n[1]));

  function colourName(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '';
    const c = lab(hex.toLowerCase());
    let best = NAMES[0], bestD = Infinity;
    for (let i = 0; i < NAMES.length; i++) {
      const n = NAMES[i], l = LABS[i];
      const d = Math.hypot(c[0] - l[0], c[1] - l[1], c[2] - l[2]);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best[0];
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = colourName;
  else root.colourName = colourName;
})(this);
