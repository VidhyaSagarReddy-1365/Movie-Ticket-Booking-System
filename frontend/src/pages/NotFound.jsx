import { Link } from "react-router-dom";
import StateMessage from "../components/StateMessage";

export default function NotFound() {
  return (
    <div className="container">
      <StateMessage
        icon="🎞️"
        title="Scene missing"
        text="The page you're looking for isn't playing here."
        action={<Link to="/" className="btn btn-primary">Back to home</Link>}
      />
    </div>
  );
}
