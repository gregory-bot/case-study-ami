import Pill from "../components/Pill";

export default function NotFound() {
  return (
    <div className="state">
      <div>
        <h1 style={{ fontSize: "3rem" }}>404</h1>
        <p style={{ margin: "10px 0 20px" }}>This page does not exist.</p>
        <Pill to="/">Back to home</Pill>
      </div>
    </div>
  );
}
