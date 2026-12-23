import Image from "next/image";

/** The great circle between the two campuses, drawn from public map data. */
export function RouteMap({ night }: { night: boolean }) {
  return (
    <figure className="route-map">
      <Image
        src={"/atlas/route-" + (night ? "night" : "day") + ".svg"}
        alt=""
        width={1200}
        height={430}
        unoptimized
      />
      <svg viewBox="0 0 1200 430" aria-hidden="true">
        <path
          pathLength="100"
          d="M1105.7,317.3L1092,303.1L1076.3,289L1058.5,275.2L1038.8,261.6L1017.3,248.4L994,235.6L942.5,211.4L885.2,189.4L823.1,170L757.3,153.6L688.8,140.3L618.8,130.4L548.5,124.1L479.1,121.5L411.7,122.7L347.4,127.5L287.5,136L232.8,148L207.7,155.2L184.3,163.3"
        />
        <circle cx="1106" cy="317" r="8" />
        <circle cx="184" cy="163" r="8" />
      </svg>
      <figcaption>
        <span className="route-end">
          <strong>College Park, Maryland</strong> 2025 to 2027
        </span>
        <span className="route-start">
          <strong>Hyderabad, India</strong> 2019 to 2023
        </span>
      </figcaption>
    </figure>
  );
}
