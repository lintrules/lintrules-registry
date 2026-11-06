const quoteStyle = {
  fontFamily: "Georgia, serif", // expect
};

const globalCss = `
  @font-face { src: url(/brand.woff2); } // expect
`;

export function Hero() {
  return (
    <section className="py-24">
      <style>{globalCss}</style>
      <blockquote style={quoteStyle}>Grow your garden</blockquote>
    </section>
  );
}
