export type Point = Readonly<{ x: number; y: number }>;
/** Top left, top right, bottom right, bottom left in image coordinates. */
export type Quad = readonly [Point, Point, Point, Point];
