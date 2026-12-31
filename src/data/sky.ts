export const starNames = ["Betelgeuse", "Aldebaran", "Rigel", "Procyon"] as const;
export type StarName = (typeof starNames)[number];

interface Place {
  /** Where the star is in the real sky, in degrees. */
  ra: number;
  dec: number;
  /** Puts the name on the left of its star. */
  left?: boolean;
}

/** `phone` is the star a name moves to on small screens, where its own is off the page or in the way. */
export const stars: Record<StarName, Place & { phone?: Place }> = {
  Betelgeuse: { ra: 88.79, dec: 7.41, phone: { ra: 88.79, dec: 7.41, left: true } },
  Aldebaran: { ra: 68.98, dec: 16.51, phone: { ra: 83, dec: -0.3 } },
  Rigel: { ra: 78.63, dec: -8.2 },
  Procyon: { ra: 114.83, dec: 5.22, phone: { ra: 86.94, dec: -9.67, left: true } },
};

const middle = { ra: 84, dec: 2 };
const degree = Math.PI / 180;

/** Flattens a place in the sky onto the page, in degrees from Orion's middle. */
export function project({ ra, dec }: Place): [x: number, y: number] {
  const a = (ra - middle.ra) * degree, d = dec * degree, m = middle.dec * degree;
  const c = Math.sin(m) * Math.sin(d) + Math.cos(m) * Math.cos(d) * Math.cos(a);
  return [
    (-Math.cos(d) * Math.sin(a)) / c / degree,
    -(Math.cos(m) * Math.sin(d) - Math.sin(m) * Math.cos(d) * Math.cos(a)) / c / degree,
  ];
}
