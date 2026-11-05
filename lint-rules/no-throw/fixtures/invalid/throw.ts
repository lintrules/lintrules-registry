export const f = (x: number) => {
  if (x < 0) throw new Error("negative"); // expect
  return x;
};
