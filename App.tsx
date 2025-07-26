import "./styles.css";
import { FlapDisplay, Presets } from "react-split-flap-effect";
import "react-split-flap-effect/extras/themes.css";

export default function App() {
  return (
    <div className="App" style={{ background: "black" }}>
      <FlapDisplay
        className="XL darkBordered"
        chars={Presets.ALPHANUM + ",!"}
        length={10}
        value={"Goodbye!"}
      />
      <FlapDisplay
        className="XL"
        chars={Presets.ALPHANUM + ",!"}
        length={24}
        value={"Goodbye!"}
      />
      <FlapDisplay
        className="XL"
        chars={Presets.ALPHANUM + ",.!"}
        length={24}
        value={"this is the end."}
      />
    </div>
  );
}
