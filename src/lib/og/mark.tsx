/** The Plainly mark as plain JSX for ImageResponse (no CSS variables there). */
export function Mark({ size }: { size: number }) {
  const u = size / 64;
  return (
    <div
      style={{
        width: size,
        height: size,
        background: "#1d4d3f",
        borderRadius: 14 * u,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: 32 * u,
          height: 44 * u,
          background: "#f6f3ec",
          borderRadius: 5 * u,
          display: "flex",
          flexDirection: "column",
          padding: `${10 * u}px ${5 * u}px`,
          gap: 5 * u,
        }}
      >
        <div style={{ width: 22 * u, height: 6 * u, background: "#f7dc6f", borderRadius: 2 * u }} />
        <div style={{ width: 22 * u, height: 3 * u, background: "#1d4d3f", borderRadius: 2 * u, marginTop: 2 * u }} />
        <div style={{ width: 14 * u, height: 3 * u, background: "#1d4d3f", borderRadius: 2 * u, marginTop: 2 * u }} />
      </div>
    </div>
  );
}
