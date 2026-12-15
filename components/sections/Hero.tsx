import { personal } from "@/lib/data";
import Icon from "@/components/ui/Icon";
import Terrain from "@/components/3d/Terrain";
export default function Hero() {
  return (
    <section className="hero" id="home">
      <div className="intro">
        <div className="discipline">Software engineer</div>
        <h1>
          <span>Hi, I’m</span> {personal.name}
          <b aria-hidden="true">.</b>
        </h1>
        <p>
          I build AI applications, automate network operations and design
          backend systems that scale.
        </p>
        <div className="cta">
          <a className="solid" href="#projects">
            Explore my work <Icon name="external" size={17} />
          </a>
          <a className="secondary" href="#contact">
            Get in touch <Icon name="mail" size={19} />
          </a>
        </div>
      </div>
      <Terrain />
    </section>
  );
}
