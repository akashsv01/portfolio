import Icon from "./ui/Icon";
import { personal } from "@/lib/data";
export default function Footer() {
  return (
    <footer className="wrap">
      <div className="sectionTop">
        <span>
          © {new Date().getFullYear()} {personal.name}
        </span>
        <a href="#home" className="textLink">
          Back to top{" "}
          <span className="reverse">
            <Icon name="down" />
          </span>
        </a>
      </div>
      <svg aria-hidden viewBox="0 0 1000 110" fill="none" stroke="currentColor">
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${106 - i * 3} Q 240 ${100 - i * 7} 480 ${100 - i} T 1000 ${106 - i * 4}`}
          />
        ))}
      </svg>
    </footer>
  );
}
