export const f = () => {
  process.stdout.write("hi"); // expect
  return process.env.HOME; // expect
};
